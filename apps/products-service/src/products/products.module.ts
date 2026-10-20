import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { ProductPriceHistory } from './entities/product-price-history.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Product, ProductPriceHistory])],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
