import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './entities/product.entity';
import { ProductPriceHistory } from './entities/product-price-history.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(ProductPriceHistory)
    private readonly priceHistoryRepository: Repository<ProductPriceHistory>,

    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateProductDto) {
    return this.productRepository.save(this.productRepository.create(dto));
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

  async update(id: number, dto: UpdateProductDto) {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Product);
      const historyRepository = manager.getRepository(ProductPriceHistory);

      const product = await repository.findOneBy({ id });

      if (!product) {
        throw new NotFoundException('Product Not Found');
      }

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

      Object.assign(product, dto);
      return repository.save(product);
    });
  }

  async adjustQuantity(id: number, delta: number) {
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

      const quantity = Number(product.quantity) + delta;
      if (quantity < 0) {
        throw new BadRequestException('Product quantity cannot be below zero');
      }

      product.quantity = quantity;
      return repository.save(product);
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
    return { message: 'Product deleted was successfully' };
  }
}
