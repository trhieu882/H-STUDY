import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { MaterialPriceType } from '@prisma/client';

export class CreatePracticeMaterialDto {
  @IsString()
  @MinLength(1)
  @MaxLength(240)
  title!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  subject!: string;

  @IsUUID()
  classId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsEnum(MaterialPriceType)
  priceType!: MaterialPriceType;

  @Transform(({ value }) =>
    value === undefined || value === '' ? undefined : Number(value),
  )
  @ValidateIf(
    (dto: CreatePracticeMaterialDto) =>
      dto.priceType === MaterialPriceType.PAID,
  )
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2_000_000_000)
  priceVnd?: number;
}
