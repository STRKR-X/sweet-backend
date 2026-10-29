import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Production } from './entities/production.entity';
import { ProductionController } from './production.controller';
import { ProductionService } from './production.service';

@Module({
  imports: [HttpModule, TypeOrmModule.forFeature([Production])],
  controllers: [ProductionController],
  providers: [ProductionService],
})
export class ProductionModule {}
