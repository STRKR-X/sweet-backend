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

  async createReturn(id: number, dto: CreateSaleReturnDto) {
    const sale = await this.findOne(id);
    this.ensureUniqueReturnProducts(dto);

    const saleItemsByProductId = new Map(
      sale.items.map((item) => [item.productId, item]),
    );
    const returnedItems = dto.items.map((item) => {
      const saleItem = saleItemsByProductId.get(item.productId);
      if (!saleItem) {
        throw new BadRequestException(
          `Product ${item.productId} does not belong to sale ${id}`,
        );
      }
      if (item.quantity > Number(saleItem.quantity)) {
        throw new BadRequestException(
          `Return quantity for product ${item.productId} exceeds the remaining sale quantity`,
        );
      }
      const unitPrice = Number(saleItem.unitPrice);
      return {
        productId: saleItem.productId,
        productName: saleItem.productName,
        quantity: item.quantity,
        unitPrice,
        lineTotal: this.money(unitPrice * item.quantity),
      };
    });

    const appliedChanges = await this.applyReturnStockChanges(
      returnedItems.map((item) => ({
        productId: item.productId,
        delta: item.quantity,
      })),
    );

    try {
      return await this.dataSource.transaction(async (manager) => {
        const salesRepository = manager.getRepository(Sale);
        const saleItemsRepository = manager.getRepository(SaleItem);
        const returnsRepository = manager.getRepository(SaleReturn);
        const returnItemsRepository = manager.getRepository(SaleReturnItem);
        const currentSale = await salesRepository.findOne({
          where: { id },
          relations: { items: true, returns: { items: true } },
        });
        if (!currentSale) throw new NotFoundException('Sale not found');

        const saleItems = new Map(
          currentSale.items.map((item) => [item.productId, item]),
        );
        for (const returnedItem of returnedItems) {
          const saleItem = saleItems.get(returnedItem.productId);
          if (!saleItem || returnedItem.quantity > Number(saleItem.quantity)) {
            throw new BadRequestException(
              `Return quantity for product ${returnedItem.productId} exceeds the remaining sale quantity`,
            );
          }
        }

        const saleReturn = await returnsRepository.save(
          returnsRepository.create({
            saleId: id,
            totalAmount: this.money(
              returnedItems.reduce((sum, item) => sum + item.lineTotal, 0),
            ),
          }),
        );
        const returnItems = await returnItemsRepository.save(
          returnedItems.map((item) =>
            returnItemsRepository.create({
              ...item,
              saleReturnId: saleReturn.id,
            }),
          ),
        );

        for (const returnedItem of returnedItems) {
          const saleItem = saleItems.get(returnedItem.productId)!;
          const remainingQuantity = this.quantity(
            Number(saleItem.quantity) - returnedItem.quantity,
          );
          if (remainingQuantity === 0) {
            await saleItemsRepository.remove(saleItem);
          } else {
            saleItem.quantity = remainingQuantity;
            saleItem.lineTotal = this.money(
              Number(saleItem.unitPrice) * remainingQuantity,
            );
            await saleItemsRepository.save(saleItem);
          }
        }

        const remainingItems = await saleItemsRepository.find({
          where: { saleId: id },
        });
        const totalAmount = this.money(
          remainingItems.reduce((sum, item) => sum + Number(item.lineTotal), 0),
        );
        const returnedAmount = Number(saleReturn.totalAmount);
        const paidAmount = this.money(
          Math.max(0, Number(currentSale.paidAmount) - returnedAmount),
        );
        const dueAmount = this.money(Math.max(0, totalAmount - paidAmount));
        currentSale.totalAmount = totalAmount;
        currentSale.paidAmount = paidAmount;
        currentSale.dueAmount = dueAmount;
        currentSale.paymentStatus = this.paymentStatusFor(
          totalAmount,
          paidAmount,
          dueAmount,
        );
        await salesRepository.save(currentSale);

        return {
          sale: {
            ...currentSale,
            items: remainingItems,
            returns: [
              ...currentSale.returns,
              { ...saleReturn, items: returnItems },
            ],
          },
          return: { ...saleReturn, items: returnItems },
        };
      });
    } catch (error) {
      await this.rollbackReturnStockChanges(appliedChanges);
      throw error;
    }
  }

  async updateReturn(id: number, returnId: number, dto: CreateSaleReturnDto) {
    this.ensureUniqueReturnProducts(dto);
    const sale = await this.findOne(id);
    const previousReturn = sale.returns.find((item) => item.id === returnId);
    if (!previousReturn) throw new NotFoundException('Sale return not found');

    const availableItems = new Map<number, {
      productId: number;
      productName: string;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
    }>(
      sale.items.map((item) => [item.productId, {
        productId: item.productId,
        productName: item.productName,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        lineTotal: Number(item.lineTotal),
      }]),
    );
    for (const item of previousReturn.items) {
      const saleItem = availableItems.get(item.productId);
      if (saleItem) saleItem.quantity = Number(saleItem.quantity) + Number(item.quantity);
      else availableItems.set(item.productId, {
        productId: item.productId,
        productName: item.productName,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        lineTotal: Number(item.lineTotal),
      });
    }
    const returnedItems = dto.items.map((item) => {
      const saleItem = availableItems.get(item.productId);
      if (!saleItem || item.quantity > Number(saleItem.quantity)) {
        throw new BadRequestException(`Return quantity for product ${item.productId} exceeds the sale quantity`);
      }
      return {
        productId: item.productId,
        productName: saleItem.productName,
        quantity: item.quantity,
        unitPrice: Number(saleItem.unitPrice),
        lineTotal: this.money(Number(saleItem.unitPrice) * item.quantity),
      };
    });
    const changes = [
      ...previousReturn.items.map((item) => ({ productId: item.productId, delta: -Number(item.quantity) })),
      ...returnedItems.map((item) => ({ productId: item.productId, delta: item.quantity })),
    ];
    const appliedChanges = await this.applyReturnStockChanges(changes);

    try {
      return await this.dataSource.transaction(async (manager) => {
        const salesRepository = manager.getRepository(Sale);
        const saleItemsRepository = manager.getRepository(SaleItem);
        const returnsRepository = manager.getRepository(SaleReturn);
        const returnItemsRepository = manager.getRepository(SaleReturnItem);
        const currentSale = await salesRepository.findOne({ where: { id }, relations: { items: true, returns: { items: true } } });
        if (!currentSale) throw new NotFoundException('Sale not found');
        const currentReturn = currentSale.returns.find((item) => item.id === returnId);
        if (!currentReturn) throw new NotFoundException('Sale return not found');

        const saleItems = new Map(currentSale.items.map((item) => [item.productId, item]));
        for (const item of currentReturn.items) this.changeSaleItemQuantity(saleItems, item, Number(item.quantity), id);
        for (const item of returnedItems) this.changeSaleItemQuantity(saleItems, item, -item.quantity, id);
        for (const item of saleItems.values()) {
          if (Number(item.quantity) === 0) await saleItemsRepository.remove(item);
          else {
            item.lineTotal = this.money(Number(item.unitPrice) * Number(item.quantity));
            await saleItemsRepository.save(item);
          }
        }
        await returnItemsRepository.delete({ saleReturnId: returnId });
        const items = await returnItemsRepository.save(returnedItems.map((item) => returnItemsRepository.create({ ...item, saleReturnId: returnId })));
        currentReturn.totalAmount = this.money(returnedItems.reduce((sum, item) => sum + item.lineTotal, 0));
        await returnsRepository.save(currentReturn);

        const remainingItems = await saleItemsRepository.find({ where: { saleId: id } });
        const totalAmount = this.money(remainingItems.reduce((sum, item) => sum + Number(item.lineTotal), 0));
        const paidAmount = this.money(Math.min(totalAmount, Math.max(0, Number(currentSale.paidAmount) + Number(previousReturn.totalAmount) - Number(currentReturn.totalAmount))));
        currentSale.totalAmount = totalAmount;
        currentSale.paidAmount = paidAmount;
        currentSale.dueAmount = this.money(totalAmount - paidAmount);
        currentSale.paymentStatus = this.paymentStatusFor(totalAmount, paidAmount, currentSale.dueAmount);
        await salesRepository.save(currentSale);
        return { sale: { ...currentSale, items: remainingItems, returns: currentSale.returns.map((item) => item.id === returnId ? { ...currentReturn, items } : item) }, return: { ...currentReturn, items } };
      });
    } catch (error) {
      await this.rollbackReturnStockChanges(appliedChanges);
      throw error;
    }
  }

  async removeReturn(id: number, returnId: number) {
    const sale = await this.findOne(id);
    const saleReturn = sale.returns.find((item) => item.id === returnId);
    if (!saleReturn) throw new NotFoundException('Sale return not found');

    const appliedChanges = await this.applyReturnStockChanges(
      saleReturn.items.map((item) => ({
        productId: item.productId,
        delta: -Number(item.quantity),
      })),
    );

    try {
      return await this.dataSource.transaction(async (manager) => {
        const salesRepository = manager.getRepository(Sale);
        const saleItemsRepository = manager.getRepository(SaleItem);
        const returnsRepository = manager.getRepository(SaleReturn);
        const currentSale = await salesRepository.findOne({
          where: { id },
          relations: { items: true, returns: { items: true } },
        });
        if (!currentSale) throw new NotFoundException('Sale not found');
        const currentReturn = currentSale.returns.find(
          (item) => item.id === returnId,
        );
        if (!currentReturn) throw new NotFoundException('Sale return not found');

        const saleItems = new Map(
          currentSale.items.map((item) => [item.productId, item]),
        );
        for (const item of currentReturn.items) {
          const saleItem = saleItems.get(item.productId);
          if (saleItem) {
            saleItem.quantity = this.quantity(
              Number(saleItem.quantity) + Number(item.quantity),
            );
            saleItem.lineTotal = this.money(
              Number(saleItem.unitPrice) * Number(saleItem.quantity),
            );
            await saleItemsRepository.save(saleItem);
          } else {
            await saleItemsRepository.save(
              saleItemsRepository.create({
                saleId: id,
                productId: item.productId,
                productName: item.productName,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                lineTotal: item.lineTotal,
              }),
            );
          }
        }
        await returnsRepository.remove(currentReturn);

        const items = await saleItemsRepository.find({ where: { saleId: id } });
        const totalAmount = this.money(
          items.reduce((sum, item) => sum + Number(item.lineTotal), 0),
        );
        const paidAmount = this.money(
          Math.min(totalAmount, Number(currentSale.paidAmount) + Number(currentReturn.totalAmount)),
        );
        const dueAmount = this.money(totalAmount - paidAmount);
        currentSale.totalAmount = totalAmount;
        currentSale.paidAmount = paidAmount;
        currentSale.dueAmount = dueAmount;
        currentSale.paymentStatus = this.paymentStatusFor(
          totalAmount,
          paidAmount,
          dueAmount,
        );
        await salesRepository.save(currentSale);
        return { ...currentSale, items, returns: currentSale.returns.filter((item) => item.id !== returnId) };
      });
    } catch (error) {
      await this.rollbackReturnStockChanges(appliedChanges);
      throw error;
    }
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

  private changeSaleItemQuantity(
    items: Map<number, SaleItem>,
    source: Pick<SaleItem, 'productId' | 'productName' | 'quantity' | 'unitPrice' | 'lineTotal'>,
    delta: number,
    saleId: number,
  ) {
    const existing = items.get(source.productId);
    if (existing) {
      existing.quantity = this.quantity(Number(existing.quantity) + delta);
      return;
    }
    if (delta < 0) throw new BadRequestException(`Product ${source.productId} does not belong to sale`);
    items.set(source.productId, {
      saleId,
      productId: source.productId,
      productName: source.productName,
      quantity: this.quantity(delta),
      unitPrice: source.unitPrice,
      lineTotal: source.lineTotal,
    } as SaleItem);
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
