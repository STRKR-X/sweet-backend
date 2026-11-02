import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ClientType, PaymentStatus } from '../entities/sale.entity';

export class CreateSaleItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  quantity!: number;
}

export class CreateSaleDto {
  @IsEnum(ClientType)
  clientType!: ClientType;

  @ValidateIf((dto: CreateSaleDto) => dto.clientType === ClientType.REGULAR)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  clientId?: number;

  @ValidateIf((dto: CreateSaleDto) => dto.clientType === ClientType.ONE_TIME)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  clientName?: string;

  @ValidateIf((dto: CreateSaleDto) => dto.clientType === ClientType.ONE_TIME)
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  clientPhone?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateSaleItemDto)
  items!: CreateSaleItemDto[];

  @IsEnum(PaymentStatus)
  paymentStatus!: PaymentStatus;

  @ValidateIf(
    (dto: CreateSaleDto) => dto.paymentStatus === PaymentStatus.PARTIALLY_PAID,
  )
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  paidAmount?: number;
}
