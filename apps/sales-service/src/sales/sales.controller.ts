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
import { CreateSaleDto } from './dto/create-sale.dto';
import { CreateSaleReturnDto } from './dto/create-sale-return.dto';
import { SalesService } from './sales.service';

@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  create(@Body() dto: CreateSaleDto) {
    return this.salesService.create(dto);
  }

  @Post(':id/returns')
  createReturn(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateSaleReturnDto,
  ) {
    return this.salesService.createReturn(id, dto);
  }

  @Put(':id/returns/:returnId')
  updateReturn(
    @Param('id', ParseIntPipe) id: number,
    @Param('returnId', ParseIntPipe) returnId: number,
    @Body() dto: CreateSaleReturnDto,
  ) {
    return this.salesService.updateReturn(id, returnId, dto);
  }

  @Delete(':id/returns/:returnId')
  removeReturn(
    @Param('id', ParseIntPipe) id: number,
    @Param('returnId', ParseIntPipe) returnId: number,
  ) {
    return this.salesService.removeReturn(id, returnId);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: CreateSaleDto) {
    return this.salesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.salesService.remove(id);
  }

  @Get()
  findAll() {
    return this.salesService.findAll();
  }

  @Get('clients')
  findClients() {
    return this.salesService.findClients();
  }

  @Get('products')
  findProducts() {
    return this.salesService.findProducts();
  }

  @Get('products/barcode/:barcode')
  findProductByBarcode(@Param('barcode') barcode: string) {
    return this.salesService.findProductByBarcode(barcode);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.salesService.findOne(id);
  }
}
