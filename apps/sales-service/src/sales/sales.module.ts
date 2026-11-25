import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sale } from './entities/sale.entity';
import { SaleItem } from './entities/sale-item.entity';
import { SaleReturn } from './entities/sale-return.entity';
import { SaleReturnItem } from './entities/sale-return-item.entity';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([Sale, SaleItem, SaleReturn, SaleReturnItem]),
  ],
  controllers: [SalesController],
  providers: [SalesService],
})
export class SalesModule {}
