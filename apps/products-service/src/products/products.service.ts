import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, MoreThan } from 'typeorm';
import { basename, join } from 'node:path';
import { existsSync, unlinkSync } from 'node:fs';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './entities/product.entity';
import { ProductPriceHistory } from './entities/product-price-history.entity';
import {
  ReturnStockMovement,
  ReturnStockMovementType,
} from './entities/return-stock-movement.entity';
import { MoveReturnStockDto } from './dto/move-return-stock.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(ProductPriceHistory)
    private readonly priceHistoryRepository: Repository<ProductPriceHistory>,

    @InjectRepository(ReturnStockMovement)
    private readonly movementsRepository: Repository<ReturnStockMovement>,

    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateProductDto, imageUrl?: string) {
    await this.ensureBarcodeIsAvailable(dto.barcode);
    return this.productRepository.save(
      this.productRepository.create({ ...dto, imageUrl: imageUrl ?? null }),
    );
  }

  findAll() {
    return this.productRepository.find();
  }

  async findOne(id: number) {
    const product = await this.productRepository.findOneBy({ id });

    if (!product) {
      throw new NotFoundException('Product Not Found');
    }

    return product;
  }

  async findByBarcode(barcode: string) {
    const product = await this.productRepository.findOneBy({ barcode });

    if (!product) {
      throw new NotFoundException('Product with this barcode was not found');
    }

    return product;
  }

  async update(id: number, dto: UpdateProductDto, imageUrl?: string) {
    const previousImageUrl = await this.dataSource.transaction(
      async (manager) => {
        const repository = manager.getRepository(Product);
        const historyRepository = manager.getRepository(ProductPriceHistory);

        const product = await repository.findOneBy({ id });

        if (!product) {
          throw new NotFoundException('Product Not Found');
        }

        await this.ensureBarcodeIsAvailable(dto.barcode, id, repository);

        if (
          dto.price !== undefined &&
          Number(dto.price) !== Number(product.price)
        ) {
          await historyRepository.save(
            historyRepository.create({
              productId: product.id,
              oldPrice: Number(product.price),
              newPrice: Number(dto.price),
            }),
          );
        }

        const oldImageUrl = product.imageUrl;
        Object.assign(product, dto);
        if (imageUrl !== undefined) product.imageUrl = imageUrl;
        await repository.save(product);
        return oldImageUrl;
      },
    );

    if (imageUrl !== undefined && previousImageUrl !== imageUrl) {
      this.removeImageFile(previousImageUrl);
    }
    return this.findOne(id);
  }

  async adjustQuantity(id: number, delta: number) {
    return this.adjustStockQuantity(id, delta, 'quantity');
  }

  async adjustReturnQuantity(id: number, delta: number) {
    return this.adjustStockQuantity(id, delta, 'returnQuantity');
  }

  private async adjustStockQuantity(
    id: number,
    delta: number,
    field: 'quantity' | 'returnQuantity',
  ) {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Product);
      const product = await repository
        .createQueryBuilder('product')
        .setLock('pessimistic_write')
        .where('product.id = :id', { id })
        .getOne();

      if (!product) {
        throw new NotFoundException('Product Not Found');
      }

      const quantity = Number(product[field]) + delta;
      if (quantity < 0) {
        throw new BadRequestException('Product stock quantity cannot be below zero');
      }

      product[field] = quantity;
      return repository.save(product);
    });
  }

  findReturnStock() {
    return this.productRepository.find({
      where: { returnQuantity: MoreThan(0) },
      order: { name: 'ASC' },
    });
  }

  findReturnStockMovements(productId?: number) {
    return this.movementsRepository.find({
      where: productId === undefined ? {} : { productId },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  // Takes goods out of the returns stock: a transfer puts them back on sale,
  // a write-off removes them for good.
  moveReturnStock(
    id: number,
    type: ReturnStockMovementType,
    dto: MoveReturnStockDto,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const products = manager.getRepository(Product);
      const product = await products.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!product) throw new NotFoundException('Product Not Found');
      if (dto.quantity > Number(product.returnQuantity)) {
        throw new BadRequestException(
          `Quantity exceeds the returns stock (${Number(product.returnQuantity)} available)`,
        );
      }

      product.returnQuantity = this.quantity(
        Number(product.returnQuantity) - dto.quantity,
      );
      if (type === ReturnStockMovementType.TRANSFER) {
        product.quantity = this.quantity(
          Number(product.quantity) + dto.quantity,
        );
      }
      await products.save(product);

      const movements = manager.getRepository(ReturnStockMovement);
      const movement = await movements.save(
        movements.create({
          productId: id,
          productName: product.name,
          type,
          quantity: dto.quantity,
          note: dto.note || null,
        }),
      );
      return {
        product: {
          ...product,
          quantity: Number(product.quantity),
          returnQuantity: Number(product.returnQuantity),
        },
        movement,
      };
    });
  }

  async getPriceHistory(id: number) {
    await this.findOne(id);

    return this.priceHistoryRepository.find({
      where: { productId: id },
      order: { changedAt: 'DESC' },
    });
  }

  async remove(id: number) {
    const product = await this.findOne(id);
    await this.productRepository.remove(product);
    this.removeImageFile(product.imageUrl);
    return { message: 'Product deleted was successfully' };
  }

  private quantity(value: number) {
    return Math.round((value + Number.EPSILON) * 1000) / 1000;
  }

  private removeImageFile(imageUrl: string | null) {
    if (!imageUrl) return;
    const filePath = join(
      process.cwd(),
      'uploads',
      'products',
      basename(imageUrl),
    );
    if (existsSync(filePath)) unlinkSync(filePath);
  }

  private async ensureBarcodeIsAvailable(
    barcode: string | undefined,
    productId?: number,
    repository = this.productRepository,
  ) {
    if (barcode === undefined) return;

    const existingProduct = await repository.findOneBy({ barcode });
    if (existingProduct && existingProduct.id !== productId) {
      throw new BadRequestException(
        'Barcode is already assigned to another product',
      );
    }
  }
}
