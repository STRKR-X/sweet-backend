import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { firstValueFrom } from 'rxjs';
import { DataSource, Repository } from 'typeorm';
import { CreateSaleDto } from './dto/create-sale.dto';
import { CreateSaleReturnDto } from './dto/create-sale-return.dto';
import { ClientType, PaymentStatus, Sale } from './entities/sale.entity';
import { SaleItem } from './entities/sale-item.entity';
import { SaleReturn } from './entities/sale-return.entity';
import { SaleReturnItem } from './entities/sale-return-item.entity';

type ClientResponse = { id: number; fullName: string; phone: string | null };
type ProductResponse = {
  id: number;
  name: string;
  barcode: string | null;
  price: number | string;
  quantity: number | string;
};

@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
    private readonly dataSource: DataSource,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  findAll() {
    return this.salesRepository.find({
      relations: { items: true, returns: { items: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number) {
    const sale = await this.salesRepository.findOne({
      where: { id },
      relations: { items: true, returns: { items: true } },
    });
    if (!sale) throw new NotFoundException('Sale not found');
    return sale;
  }

  findClients() {
    return this.request<ClientResponse[]>('clients', 'get', '/clients');
  }

  findProducts() {
    return this.request<ProductResponse[]>('products', 'get', '/products');
  }

  findProductByBarcode(barcode: string) {
    return this.request<ProductResponse>(
      'products',
      'get',
      `/products/barcode/${encodeURIComponent(barcode)}`,
    );
  }

  async create(dto: CreateSaleDto) {
    const prepared = await this.prepareSale(dto);
    const appliedChanges = await this.applyStockChanges(
      prepared.items.map((item) => ({
        productId: item.productId,
        delta: -item.quantity,
      })),
    );

    try {
      return await this.dataSource.transaction(async (manager) => {
        const salesRepository = manager.getRepository(Sale);
        const itemsRepository = manager.getRepository(SaleItem);
        const sale = await salesRepository.save(
          salesRepository.create(prepared.sale),
        );
        const items = await itemsRepository.save(
          prepared.items.map((item) =>
            itemsRepository.create({ ...item, saleId: sale.id }),
          ),
        );
        return { ...sale, items };
      });
    } catch (error) {
      await this.rollbackStockChanges(appliedChanges);
      throw error;
    }
  }

  createReturn(id: number, dto: CreateSaleReturnDto) {
    return this.changeReturn(id, null, dto);
  }

  updateReturn(id: number, returnId: number, dto: CreateSaleReturnDto) {
    return this.changeReturn(id, returnId, dto);
  }

  async removeReturn(id: number, returnId: number) {
    const { sale } = await this.changeReturn(id, returnId, null);
    return sale;
  }

  async update(id: number, dto: CreateSaleDto) {
    const currentSale = await this.findOne(id);
    const restored = await this.applyStockChanges(
      currentSale.items.map((item) => ({
        productId: item.productId,
        delta: Number(item.quantity),
      })),
    );

    try {
      const prepared = await this.prepareSale(dto);
      const deducted = await this.applyStockChanges(
        prepared.items.map((item) => ({
          productId: item.productId,
          delta: -item.quantity,
        })),
      );

      try {
        return await this.dataSource.transaction(async (manager) => {
          const salesRepository = manager.getRepository(Sale);
          const itemsRepository = manager.getRepository(SaleItem);
          const sale = await salesRepository.findOneByOrFail({ id });

          Object.assign(sale, prepared.sale);
          await salesRepository.save(sale);
          await itemsRepository.delete({ saleId: id });
          const items = await itemsRepository.save(
            prepared.items.map((item) =>
              itemsRepository.create({ ...item, saleId: id }),
            ),
          );
          return { ...sale, items };
        });
      } catch (error) {
        await this.rollbackStockChanges(deducted);
        throw error;
      }
    } catch (error) {
      await this.rollbackStockChanges(restored);
      throw error;
    }
  }

  async remove(id: number) {
    const sale = await this.findOne(id);
    const restored = await this.applyStockChanges(
      sale.items.map((item) => ({
        productId: item.productId,
        delta: Number(item.quantity),
      })),
    );

    try {
      await this.salesRepository.remove(sale);
      return { message: 'Sale deleted successfully' };
    } catch (error) {
      await this.rollbackStockChanges(restored);
      throw error;
    }
  }

  // Creates (returnId is null), edits or deletes (dto is null) a return.
  // The previous state of the return is undone first and the new one applied on
  // top, so all three operations share the same arithmetic.
  private async changeReturn(
    saleId: number,
    returnId: number | null,
    dto: CreateSaleReturnDto | null,
  ) {
    if (dto) this.ensureUniqueReturnProducts(dto);
    let appliedChanges: Array<{ productId: number; delta: number }> = [];

    try {
      return await this.dataSource.transaction(async (manager) => {
        const salesRepository = manager.getRepository(Sale);
        const saleItemsRepository = manager.getRepository(SaleItem);
        const returnsRepository = manager.getRepository(SaleReturn);
        const returnItemsRepository = manager.getRepository(SaleReturnItem);

        // Lock the sale so that parallel returns cannot exceed its quantity.
        const lockedSale = await salesRepository.findOne({
          where: { id: saleId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!lockedSale) throw new NotFoundException('Sale not found');
        const saleItems = await saleItemsRepository.findBy({ saleId });
        const previousReturn =
          returnId === null
            ? null
            : await returnsRepository.findOne({
                where: { id: returnId, saleId },
                relations: { items: true },
              });
        if (returnId !== null && !previousReturn) {
          throw new NotFoundException('Sale return not found');
        }

        const quantities = new Map(
          saleItems.map((item) => [
            item.productId,
            {
              saleItemId: item.id as number | null,
              productName: item.productName,
              unitPrice: Number(item.unitPrice),
              quantity: Number(item.quantity),
            },
          ]),
        );
        const stockDeltas = new Map<number, number>();
        for (const item of previousReturn?.items ?? []) {
          const quantity = Number(item.quantity);
          const current = quantities.get(item.productId);
          quantities.set(item.productId, {
            saleItemId: current?.saleItemId ?? null,
            productName: current?.productName ?? item.productName,
            unitPrice: current?.unitPrice ?? Number(item.unitPrice),
            quantity: this.quantity((current?.quantity ?? 0) + quantity),
          });
          stockDeltas.set(item.productId, -quantity);
        }

        const returnedItems = (dto?.items ?? []).map((item) => {
          const current = quantities.get(item.productId);
          if (!current) {
            throw new BadRequestException(
              `Product ${item.productId} does not belong to sale ${saleId}`,
            );
          }
          if (item.quantity > current.quantity) {
            throw new BadRequestException(
              `Return quantity for product ${item.productId} exceeds the remaining sale quantity`,
            );
          }
          current.quantity = this.quantity(current.quantity - item.quantity);
          stockDeltas.set(
            item.productId,
            this.quantity(
              (stockDeltas.get(item.productId) ?? 0) + item.quantity,
            ),
          );
          return {
            productId: item.productId,
            productName: current.productName,
            quantity: item.quantity,
            unitPrice: current.unitPrice,
            lineTotal: this.money(current.unitPrice * item.quantity),
          };
        });

        // Rows are written explicitly: saving a Sale or SaleReturn with stale
        // loaded relations makes TypeORM delete the rows missing from them.
        let totalAmount = 0;
        for (const [productId, item] of quantities) {
          const { saleItemId, productName, unitPrice, quantity } = item;
          const lineTotal = this.money(unitPrice * quantity);
          totalAmount = this.money(totalAmount + lineTotal);
          if (quantity === 0) {
            if (saleItemId) await saleItemsRepository.delete(saleItemId);
          } else if (saleItemId) {
            await saleItemsRepository.update(saleItemId, {
              quantity,
              lineTotal,
            });
          } else {
            await saleItemsRepository.insert({
              saleId,
              productId,
              productName,
              quantity,
              unitPrice,
              lineTotal,
            });
          }
        }

        const returnAmount = this.money(
          returnedItems.reduce((sum, item) => sum + item.lineTotal, 0),
        );
        const paidBeforeReturn = this.money(
          Number(lockedSale.paidAmount) +
            Number(previousReturn?.refundedAmount ?? 0),
        );
        const paidAmount = this.money(
          Math.min(totalAmount, Math.max(0, paidBeforeReturn - returnAmount)),
        );
        const dueAmount = this.money(totalAmount - paidAmount);
        await salesRepository.update(saleId, {
          totalAmount,
          paidAmount,
          dueAmount,
          paymentStatus: this.paymentStatusFor(
            totalAmount,
            paidAmount,
            dueAmount,
          ),
        });

        let savedReturnId = returnId;
        if (!dto) {
          await returnsRepository.delete(returnId!);
        } else {
          const amounts = {
            totalAmount: returnAmount,
            refundedAmount: this.money(paidBeforeReturn - paidAmount),
          };
          if (savedReturnId === null) {
            const saved = await returnsRepository.save(
              returnsRepository.create({ saleId, ...amounts }),
            );
            savedReturnId = saved.id;
          } else {
            await returnsRepository.update(savedReturnId, amounts);
            await returnItemsRepository.delete({ saleReturnId: savedReturnId });
          }
          await returnItemsRepository.insert(
            returnedItems.map((item) => ({
              ...item,
              saleReturnId: savedReturnId!,
            })),
          );
        }

        const sale = await salesRepository.findOneOrFail({
          where: { id: saleId },
          relations: { items: true, returns: { items: true } },
        });

        // Stock lives in another service, so change it last: a failure here
        // rolls the whole transaction back.
        appliedChanges = await this.applyReturnStockChanges(
          [...stockDeltas]
            .filter(([, delta]) => delta !== 0)
            .map(([productId, delta]) => ({ productId, delta })),
        );

        const saleReturn = sale.returns.find(
          (item) => item.id === savedReturnId,
        );
        return {
          sale: { ...sale, totalAmount, paidAmount, dueAmount },
          return: saleReturn && {
            ...saleReturn,
            totalAmount: Number(saleReturn.totalAmount),
            refundedAmount: Number(saleReturn.refundedAmount),
            items: saleReturn.items.map((item) => ({
              ...item,
              quantity: Number(item.quantity),
              unitPrice: Number(item.unitPrice),
              lineTotal: Number(item.lineTotal),
            })),
          },
        };
      });
    } catch (error) {
      await this.rollbackReturnStockChanges(appliedChanges);
      throw error;
    }
  }

  private async prepareSale(dto: CreateSaleDto) {
    this.ensureUniqueProducts(dto);
    const client = await this.resolveClient(dto);
    const items = await Promise.all(
      dto.items.map(async (item) => {
        const product = await this.getProduct(item.productId);
        if (Number(product.quantity) < item.quantity) {
          throw new BadRequestException(
            `Insufficient quantity for product ${product.id}`,
          );
        }
        const unitPrice = Number(product.price);
        return {
          productId: product.id,
          productName: product.name,
          quantity: item.quantity,
          unitPrice,
          lineTotal: this.money(unitPrice * item.quantity),
        };
      }),
    );
    const totalAmount = this.money(
      items.reduce((sum, item) => sum + item.lineTotal, 0),
    );
    const { paidAmount, dueAmount } = this.resolvePayment(dto, totalAmount);

    return {
      sale: {
        clientType: dto.clientType,
        clientId: client.id,
        clientName: client.name,
        clientPhone: client.phone,
        paymentStatus: dto.paymentStatus,
        totalAmount,
        paidAmount,
        dueAmount,
      },
      items,
    };
  }

  private async applyStockChanges(
    changes: Array<{ productId: number; delta: number }>,
  ) {
    const applied: Array<{ productId: number; delta: number }> = [];
    try {
      for (const change of changes) {
        await this.changeProductQuantity(change.productId, change.delta);
        applied.push(change);
      }
      return applied;
    } catch (error) {
      await this.rollbackStockChanges(applied);
      throw error;
    }
  }

  private async rollbackStockChanges(
    changes: Array<{ productId: number; delta: number }>,
  ) {
    await Promise.all(
      changes.map((change) =>
        this.changeProductQuantity(change.productId, -change.delta),
      ),
    );
  }

  private async applyReturnStockChanges(
    changes: Array<{ productId: number; delta: number }>,
  ) {
    const applied: Array<{ productId: number; delta: number }> = [];
    try {
      for (const change of changes) {
        await this.changeProductReturnQuantity(change.productId, change.delta);
        applied.push(change);
      }
      return applied;
    } catch (error) {
      await this.rollbackReturnStockChanges(applied);
      throw error;
    }
  }

  private async rollbackReturnStockChanges(
    changes: Array<{ productId: number; delta: number }>,
  ) {
    await Promise.all(
      changes.map((change) =>
        this.changeProductReturnQuantity(change.productId, -change.delta),
      ),
    );
  }

  private async resolveClient(dto: CreateSaleDto) {
    if (dto.clientType === ClientType.ONE_TIME) {
      return { id: null, name: dto.clientName!, phone: dto.clientPhone! };
    }

    if (!dto.clientId) {
      throw new BadRequestException(
        'clientId is required for a regular client',
      );
    }
    const client = await this.request<ClientResponse>(
      'clients',
      'get',
      `/clients/${dto.clientId}`,
    );
    return { id: client.id, name: client.fullName, phone: client.phone };
  }

  private resolvePayment(dto: CreateSaleDto, totalAmount: number) {
    if (dto.paymentStatus === PaymentStatus.FULLY_PAID) {
      return { paidAmount: totalAmount, dueAmount: 0 };
    }
    if (dto.paymentStatus === PaymentStatus.ON_CREDIT) {
      return { paidAmount: 0, dueAmount: totalAmount };
    }

    const paidAmount = this.money(dto.paidAmount ?? 0);
    if (paidAmount <= 0 || paidAmount >= totalAmount) {
      throw new BadRequestException(
        'Partial payment must be greater than zero and less than the total amount',
      );
    }
    return { paidAmount, dueAmount: this.money(totalAmount - paidAmount) };
  }

  private ensureUniqueProducts(dto: CreateSaleDto) {
    const productIds = dto.items.map((item) => item.productId);
    if (new Set(productIds).size !== productIds.length) {
      throw new BadRequestException(
        'Each product can be included only once in a sale',
      );
    }
  }

  private ensureUniqueReturnProducts(dto: CreateSaleReturnDto) {
    const productIds = dto.items.map((item) => item.productId);
    if (new Set(productIds).size !== productIds.length) {
      throw new BadRequestException(
        'Each product can be included only once in a return',
      );
    }
  }

  private paymentStatusFor(
    totalAmount: number,
    paidAmount: number,
    dueAmount: number,
  ) {
    if (totalAmount === 0 || dueAmount === 0) return PaymentStatus.FULLY_PAID;
    if (paidAmount === 0) return PaymentStatus.ON_CREDIT;
    return PaymentStatus.PARTIALLY_PAID;
  }

  private getProduct(id: number) {
    return this.request<ProductResponse>('products', 'get', `/products/${id}`);
  }

  private changeProductQuantity(id: number, delta: number) {
    return this.request('products', 'patch', `/products/${id}/quantity`, {
      delta,
    });
  }

  private changeProductReturnQuantity(id: number, delta: number) {
    return this.request('products', 'patch', `/products/${id}/return-quantity`, {
      delta,
    });
  }

  private async request<T>(
    service: 'clients' | 'products',
    method: 'get' | 'patch',
    path: string,
    data?: unknown,
  ): Promise<T> {
    const isClientsService = service === 'clients';
    const baseUrl = this.configService.get<string>(
      isClientsService ? 'CLIENTS_SERVICE_URL' : 'PRODUCTS_SERVICE_URL',
      isClientsService ? 'http://localhost:3011' : 'http://localhost:3012',
    );

    try {
      const response = await firstValueFrom(
        this.httpService.request({
          method,
          url: `${baseUrl}${path}`,
          data,
          validateStatus: () => true,
        }),
      );
      if (response.status >= 200 && response.status < 300) {
        return response.data as T;
      }

      const message = this.errorMessage(response.data);
      if (response.status === 404) throw new NotFoundException(message);
      throw new BadRequestException(message);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadGatewayException(
        `${isClientsService ? 'Clients' : 'Products'} service unavailable`,
      );
    }
  }

  private errorMessage(data: unknown) {
    if (typeof data === 'object' && data !== null && 'message' in data) {
      const message = (data as { message?: unknown }).message;
      return Array.isArray(message) ? message.join(', ') : String(message);
    }
    return 'Service request failed';
  }

  private money(value: number) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  private quantity(value: number) {
    return Math.round((value + Number.EPSILON) * 1000) / 1000;
  }
}
