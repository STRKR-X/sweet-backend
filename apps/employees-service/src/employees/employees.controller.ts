import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { EmployeesService } from './employees.service';
import { LoginDto } from './dto/login.dto';
import { BootstrapAdminDto } from './dto/bootstrap-admin.dto';

type UploadedImage = { filename: string };

const employeeImagesDirectory = join(process.cwd(), 'uploads', 'employees');
if (!existsSync(employeeImagesDirectory)) {
  mkdirSync(employeeImagesDirectory, { recursive: true });
}

const employeeImageUploadOptions = {
  storage: diskStorage({
    destination: employeeImagesDirectory,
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
    callback(
      null,
      ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype),
    );
  },
};

@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post()
  @UseInterceptors(FileInterceptor('image', employeeImageUploadOptions))
  create(
    @Body() dto: CreateEmployeeDto,
    @UploadedFile() image?: UploadedImage,
  ) {
    return this.employeesService.create(dto, this.imageUrl(image));
  }

  @Post('auth/login')
  login(@Body() dto: LoginDto) {
    return this.employeesService.login(dto);
  }

  @Post('auth/bootstrap-admin')
  bootstrapAdmin(@Body() dto: BootstrapAdminDto) {
    return this.employeesService.bootstrapAdmin(dto);
  }

  @Get()
  findAll() {
    return this.employeesService.findAll();
  }

  @Get('images/:filename')
  getImage(@Param('filename') filename: string, @Res() response: Response) {
    return response.sendFile(filename, {
      root: employeeImagesDirectory,
      dotfiles: 'deny',
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.employeesService.findOne(id);
  }

  @Patch(':id')
  @UseInterceptors(FileInterceptor('image', employeeImageUploadOptions))
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEmployeeDto,
    @UploadedFile() image?: UploadedImage,
  ) {
    return this.employeesService.update(id, dto, this.imageUrl(image));
  }

  @Put(':id')
  @UseInterceptors(FileInterceptor('image', employeeImageUploadOptions))
  replace(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateEmployeeDto,
    @UploadedFile() image?: UploadedImage,
  ) {
    return this.employeesService.update(id, dto, this.imageUrl(image));
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.employeesService.remove(id);
  }

  private imageUrl(image?: UploadedImage) {
    return image ? `/api/employees/images/${image.filename}` : undefined;
  }
}
