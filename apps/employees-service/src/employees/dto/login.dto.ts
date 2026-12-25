import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { normalizePhone, PHONE_MESSAGE, PHONE_PATTERN } from '../phone.util';

// Either phone (preferred) or username identifies the employee.
export class LoginDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? normalizePhone(value) : value,
  )
  @ValidateIf((dto: LoginDto) => dto.username === undefined || dto.phone !== undefined)
  @IsString()
  @Matches(PHONE_PATTERN, { message: PHONE_MESSAGE })
  phone?: string;

  @ValidateIf((dto: LoginDto) => dto.username !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  username?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password!: string;
}
