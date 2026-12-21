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
import { AuthController } from './auth/auth.controller';
import { UpdatesController } from './updates/updates.controller';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './auth/jwt-auth.guard';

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
    AuthController,
    UpdatesController,
  ],
  providers: [AppService, { provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule {}
