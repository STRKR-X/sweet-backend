import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { ProductsController } from './products/products.controller';
import { ClientsController } from './clients/clients.controller';
import { ProductionController } from './production/production.controller';
import { FinanceController } from './finance/finance.controller';
import { SalesController } from './sales/sales.controller';
import { EmployeesController } from './employees/employees.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), HttpModule],
  controllers: [
    AppController,
    ProductsController,
    ClientsController,
    ProductionController,
    FinanceController,
    SalesController,
    EmployeesController,
  ],
  providers: [AppService],
})
export class AppModule {}
