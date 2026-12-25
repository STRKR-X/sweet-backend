import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { basename, join } from 'node:path';
import { existsSync, unlinkSync } from 'node:fs';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { Employee } from './entities/employee.entity';
import { createHmac } from 'node:crypto';
import { LoginDto } from './dto/login.dto';
import { hashPassword, verifyPassword } from './password.util';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeesRepository: Repository<Employee>,
  ) {}

  async create(dto: CreateEmployeeDto, imageUrl?: string) {
    const { password, ...employeeDto } = dto;
    await this.ensureUnique(dto);
    return this.withoutPasswordHash(await this.employeesRepository.save(
      this.employeesRepository.create({
        ...employeeDto,
        passwordHash: hashPassword(password),
        imageUrl: imageUrl ?? null,
      }),
    ));
  }

  async bootstrapAdmin(dto: CreateEmployeeDto) {
    if (await this.employeesRepository.count({ where: { role: 'ADMIN' } })) {
      throw new BadRequestException('Administrator has already been initialized');
    }
    return this.create({ ...dto, role: 'ADMIN' });
  }

  async login(dto: LoginDto) {
    const employee = await this.employeesRepository
      .createQueryBuilder('employee')
      .addSelect('employee.passwordHash')
      .where(
        dto.phone ? 'employee.phone = :login' : 'employee.username = :login',
        { login: dto.phone ?? dto.username },
      )
      .getOne();
    if (!employee || !verifyPassword(dto.password, employee.passwordHash)) {
      throw new UnauthorizedException(
        `Invalid ${dto.phone ? 'phone' : 'username'} or password`,
      );
    }
    return {
      accessToken: this.signToken({ sub: employee.id, role: employee.role, username: employee.username }),
      employee: { id: employee.id, fullName: employee.fullName, role: employee.role, username: employee.username, phone: employee.phone },
    };
  }

  findAll() {
    return this.employeesRepository.find({
      where: { isSystem: false },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number) {
    const employee = await this.employeesRepository.findOneBy({ id, isSystem: false });
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }

  async update(id: number, dto: UpdateEmployeeDto, imageUrl?: string) {
    const employee = await this.findOne(id);
    await this.ensureUnique(dto, id);
    const previousImageUrl = employee.imageUrl;
    const { password, ...employeeDto } = dto;
    Object.assign(employee, employeeDto);
    if (password) employee.passwordHash = hashPassword(password);
    if (imageUrl !== undefined) employee.imageUrl = imageUrl;
    const updatedEmployee = await this.employeesRepository.save(employee);

    if (imageUrl !== undefined && previousImageUrl !== imageUrl) {
      this.removeImageFile(previousImageUrl);
    }
    return this.withoutPasswordHash(updatedEmployee);
  }

  async remove(id: number) {
    const employee = await this.findOne(id);
    await this.employeesRepository.remove(employee);
    this.removeImageFile(employee.imageUrl);
    return { message: 'Employee deleted successfully' };
  }

  private async ensureUnique(dto: UpdateEmployeeDto, currentId?: number) {
    if (dto.username) {
      const owner = await this.employeesRepository.findOneBy({ username: dto.username });
      if (owner && owner.id !== currentId) throw new BadRequestException('Username is already in use');
    }
    if (dto.phone) {
      const owner = await this.employeesRepository.findOneBy({ phone: dto.phone });
      if (owner && owner.id !== currentId) throw new BadRequestException('Phone is already in use');
    }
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

  private signToken(payload: { sub: number; role: string; username: string | null }) {
    const header = this.base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = this.base64Url(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12 }));
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET is required');
    const signature = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
    return `${header}.${body}.${signature}`;
  }

  private base64Url(value: string) {
    return Buffer.from(value).toString('base64url');
  }

  private withoutPasswordHash(employee: Employee) {
    const { passwordHash: _passwordHash, isSystem: _isSystem, ...result } = employee;
    return result;
  }
}
