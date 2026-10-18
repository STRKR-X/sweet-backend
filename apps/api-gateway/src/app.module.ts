import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HttpModule } from '@nestjs/axios';
import { ProductsController } from './products/products.controller';
import { ClientsController } from './clients/clients.controller';

@Module({
  imports: [HttpModule],
  controllers: [AppController, ProductsController, ClientsController],
  providers: [AppService],
})
export class AppModule {}
