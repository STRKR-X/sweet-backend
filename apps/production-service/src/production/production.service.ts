import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CreateProductionDto } from './dto/create-production.dto';
import { UpdateProductionDto } from './dto/update-production.dto';
import { Production } from './entities/production.entity';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ProductionService {
  constructor(
    @InjectRepository(Production)
    private readonly productionRepository: Repository<Production>,
    private readonly dataSource: DataSource,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  findAll() {
    return this.productionRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: number) {
    const entry = await this.productionRepository.findOneBy({ id });
    if (!entry) {
      throw new NotFoundException('Production entry not found');
    }
    return entry;
  }

  async findProducts(): Promise<unknown> {
    return this.requestProductsService('get', '/products');
  }

  async findProductByBarcode(barcode: string): Promise<unknown> {
    return this.requestProductsService(
      'get',
      `/products/barcode/${encodeURIComponent(barcode)}`,
    );
  }

  create(dto: CreateProductionDto) {
    return this.dataSource.transaction(async (manager) => {
      await this.changeProductQuantity(dto.productId, dto.quantity);
      const repository = manager.getRepository(Production);
      return repository.save(repository.create(dto));
    });
  }

  update(id: number, dto: UpdateProductionDto) {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Production);
      const entry = await repository.findOneBy({ id });
      if (!entry) {
        throw new NotFoundException('Production entry not found');
      }

      const nextProductId = dto.productId ?? entry.productId;
      const nextQuantity = dto.quantity ?? Number(entry.quantity);

      if (nextProductId === entry.productId) {
        await this.changeProductQuantity(
          entry.productId,
          nextQuantity - Number(entry.quantity),
        );
      } else {
        await this.changeProductQuantity(nextProductId, nextQuantity);
        await this.changeProductQuantity(
          entry.productId,
          -Number(entry.quantity),
        );
      }

      Object.assign(entry, {
        productId: nextProductId,
        quantity: nextQuantity,
      });
      return repository.save(entry);
    });
  }

  remove(id: number) {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Production);
      const entry = await repository.findOneBy({ id });
      if (!entry) {
        throw new NotFoundException('Production entry not found');
      }

      await this.changeProductQuantity(
        entry.productId,
        -Number(entry.quantity),
      );
      await repository.remove(entry);
      return { message: 'Production entry deleted successfully' };
    });
  }

  private async changeProductQuantity(productId: number, delta: number) {
    if (delta === 0) return;

    await this.requestProductsService(
      'patch',
      `/products/${productId}/quantity`,
      {
        delta,
      },
    );
  }

  private async requestProductsService(
    method: 'get' | 'patch',
    path: string,
    data?: unknown,
  ): Promise<unknown> {
    const baseUrl = this.configService.get<string>(
      'PRODUCTS_SERVICE_URL',
      'http://localhost:3012',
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
        return response.data as unknown;
      }

      const message = this.getErrorMessage(response.data);
      if (response.status === 404) {
        throw new NotFoundException(message);
      }
      throw new BadRequestException(message);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadGatewayException('Products service unavailable');
    }
  }

  private getErrorMessage(data: unknown) {
    if (typeof data === 'object' && data !== null && 'message' in data) {
      const message = (data as { message?: unknown }).message;
      return Array.isArray(message) ? message.join(', ') : String(message);
    }
    return 'Products service request failed';
  }
}
