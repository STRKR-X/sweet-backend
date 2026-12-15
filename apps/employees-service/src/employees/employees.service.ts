import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { basename, join } from 'node:path';
import { existsSync, unlinkSync } from 'node:fs';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { Employee } from './entities/employee.entity';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeesRepository: Repository<Employee>,
  ) {}

  create(dto: CreateEmployeeDto, imageUrl?: string) {
    return this.employeesRepository.save(
      this.employeesRepository.create({ ...dto, imageUrl: imageUrl ?? null }),
    );
  }

  findAll() {
    return this.employeesRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: number) {
    const employee = await this.employeesRepository.findOneBy({ id });
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }

  async update(id: number, dto: UpdateEmployeeDto, imageUrl?: string) {
    const employee = await this.findOne(id);
    const previousImageUrl = employee.imageUrl;
    Object.assign(employee, dto);
    if (imageUrl !== undefined) employee.imageUrl = imageUrl;
    const updatedEmployee = await this.employeesRepository.save(employee);

    if (imageUrl !== undefined && previousImageUrl !== imageUrl) {
      this.removeImageFile(previousImageUrl);
    }
    return updatedEmployee;
  }

  async remove(id: number) {
    const employee = await this.findOne(id);
    await this.employeesRepository.remove(employee);
    this.removeImageFile(employee.imageUrl);
    return { message: 'Employee deleted successfully' };
  }

  private removeImageFile(imageUrl: string | null) {
    if (!imageUrl) return;
    const filePath = join(
      process.cwd(),
      'uploads',
      'employees',
      basename(imageUrl),
    );
    if (existsSync(filePath)) unlinkSync(filePath);
  }
}
