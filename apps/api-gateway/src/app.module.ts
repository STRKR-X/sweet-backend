import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HttpModule } from '@nestjs/axios';
import { ProductsController } from './products/products.controller';
import { ClientsController } from './clients/clients.controller';
import { ProductionController } from './production/production.controller';
import { FinanceController } from './finance/finance.controller';

@Module({
  imports: [HttpModule],
  controllers: [
    AppController,
    ProductsController,
    ClientsController,
    ProductionController,
    FinanceController,
  ],
  providers: [AppService],
})
export class AppModule {}
