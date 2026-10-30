import { Type } from "class-transformer";
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";
import { FinanceDirection } from "../entities/finance-entry.entity";

export class CreateFinanceEntryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  clientId!: number;

  @IsEnum(FinanceDirection)
  direction!: FinanceDirection;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
