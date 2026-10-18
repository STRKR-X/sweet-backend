import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HttpModule } from '@nestjs/axios';
import { ProductsController } from './products/products.controller';

@Module({
  imports: [HttpModule],
  controllers: [AppController, ProductsController],
  providers: [AppService],
})
export class AppModule {}
