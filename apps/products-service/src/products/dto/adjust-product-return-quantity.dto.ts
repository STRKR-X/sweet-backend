import { Type } from 'class-transformer';
import { IsNumber } from 'class-validator';

export class AdjustProductReturnQuantityDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  delta!: number;
}
