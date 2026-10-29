import { Type } from 'class-transformer';
import { IsNumber, NotEquals } from 'class-validator';

export class AdjustProductQuantityDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @NotEquals(0)
  delta!: number;
}
