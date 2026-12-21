import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { CreateProductionDto } from './dto/create-production.dto';
import { UpdateProductionDto } from './dto/update-production.dto';
import { ProductionService } from './production.service';

@Controller('productions')
export class ProductionController {
  constructor(private readonly productionService: ProductionService) {}

  @Post()
  create(@Body() dto: CreateProductionDto) {
    return this.productionService.create(dto);
  }

  @Get()
  findAll() {
    return this.productionService.findAll();
  }

  @Get('products')
  findProducts() {
    return this.productionService.findProducts();
  }

  @Get('products/barcode/:barcode')
  findProductByBarcode(@Param('barcode') barcode: string) {
    return this.productionService.findProductByBarcode(barcode);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productionService.findOne(id);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductionDto,
  ) {
    return this.productionService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.productionService.remove(id);
  }
}
