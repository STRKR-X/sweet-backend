import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { ProductPriceHistory } from './entities/product-price-history.entity';
import { ReturnStockMovement } from './entities/return-stock-movement.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product,
      ProductPriceHistory,
      ReturnStockMovement,
    ]),
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
