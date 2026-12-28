import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  Put,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { existsSync, mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { extname, join } from 'node:path';
import type { Response } from 'express';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AdjustProductQuantityDto } from './dto/adjust-product-quantity.dto';
import { AdjustProductReturnQuantityDto } from './dto/adjust-product-return-quantity.dto';
import { MoveReturnStockDto } from './dto/move-return-stock.dto';
import { ReturnStockMovementType } from './entities/return-stock-movement.entity';

type UploadedImage = { filename: string };

const productImagesDirectory = join(process.cwd(), 'uploads', 'products');
if (!existsSync(productImagesDirectory)) {
  mkdirSync(productImagesDirectory, { recursive: true });
}

const productImageUploadOptions = {
  storage: diskStorage({
    destination: productImagesDirectory,
    filename: (_request, file, callback) =>
      callback(
        null,
        `${randomUUID()}${extname(file.originalname).toLowerCase()}`,
      ),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (
    _request: unknown,
    file: { mimetype: string },
    callback: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    callback(null, allowedMimeTypes.includes(file.mimetype));
  },
};

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('image', productImageUploadOptions))
  create(@Body() dto: CreateProductDto, @UploadedFile() image?: UploadedImage) {
    return this.productsService.create(dto, this.imageUrl(image));
  }

  @Get()
  findAll() {
    return this.productsService.findAll();
  }

  @Get('images/:filename')
  getImage(@Param('filename') filename: string, @Res() response: Response) {
    return response.sendFile(filename, {
      root: productImagesDirectory,
      dotfiles: 'deny',
    });
  }

  @Get('barcode/:barcode')
  findByBarcode(@Param('barcode') barcode: string) {
    return this.productsService.findByBarcode(barcode);
  }

  @Get('return-stock')
  findReturnStock() {
    return this.productsService.findReturnStock();
  }

  @Get('return-stock/movements')
  findReturnStockMovements() {
    return this.productsService.findReturnStockMovements();
  }

  @Get(':id/return-stock/movements')
  findProductReturnStockMovements(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.findReturnStockMovements(id);
  }

  @Post(':id/return-stock/transfer')
  transferReturnStock(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: MoveReturnStockDto,
  ) {
    return this.productsService.moveReturnStock(
      id,
      ReturnStockMovementType.TRANSFER,
      dto,
    );
  }

  @Post(':id/return-stock/write-off')
  writeOffReturnStock(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: MoveReturnStockDto,
  ) {
    return this.productsService.moveReturnStock(
      id,
      ReturnStockMovementType.WRITE_OFF,
      dto,
    );
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Get(':id/price-history')
  getPriceHistory(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.getPriceHistory(id);
  }

  @Patch(':id')
  @UseInterceptors(FileInterceptor('image', productImageUploadOptions))
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
    @UploadedFile() image?: UploadedImage,
  ) {
    return this.productsService.update(id, dto, this.imageUrl(image));
  }

  @Patch(':id/quantity')
  adjustQuantity(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AdjustProductQuantityDto,
  ) {
    return this.productsService.adjustQuantity(id, dto.delta);
  }

  @Patch(':id/return-quantity')
  adjustReturnQuantity(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AdjustProductReturnQuantityDto,
  ) {
    return this.productsService.adjustReturnQuantity(id, dto.delta);
  }

  @Put(':id')
  @UseInterceptors(FileInterceptor('image', productImageUploadOptions))
  replace(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateProductDto,
    @UploadedFile() image?: UploadedImage,
  ) {
    return this.productsService.update(id, dto, this.imageUrl(image));
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.remove(id);
  }

  private imageUrl(image?: UploadedImage) {
    return image ? `/api/products/images/${image.filename}` : undefined;
  }
}
