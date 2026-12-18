import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class CardPaymentDto {
  @ApiProperty({ description: 'Número de tarjeta (PAN), validado con algoritmo de Luhn' })
  @IsString()
  @Matches(/^[\d\s]{13,23}$/, { message: 'Formato de número de tarjeta inválido' })
  number!: string;

  @ApiProperty({ example: '123' })
  @IsString()
  @Matches(/^\d{3,4}$/, { message: 'CVC inválido (3 o 4 dígitos)' })
  cvc!: string;

  @ApiProperty({ example: '12' })
  @IsString()
  @Matches(/^(0[1-9]|1[0-2])$/, { message: 'Mes de expiración inválido (01-12)' })
  expMonth!: string;

  @ApiProperty({ example: '29' })
  @IsString()
  @Matches(/^\d{2}$/, { message: 'Año de expiración inválido (YY)' })
  expYear!: string;

  @ApiProperty({ example: 'JANE DOE', minLength: 5 })
  @IsString()
  @IsNotEmpty()
  @MinLength(5, { message: 'El nombre del titular debe tener al menos 5 caracteres' })
  cardHolder!: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: 36 })
  @IsInt()
  @Min(1)
  @Max(36)
  installments!: number;
}

export class DeliveryPaymentDto {
  @ApiProperty({ example: 'Calle 100 # 15-20' })
  @IsString()
  @IsNotEmpty()
  address!: string;

  @ApiProperty({ example: 'Bogota' })
  @IsString()
  @IsNotEmpty()
  city!: string;

  @ApiPropertyOptional({ example: '110111' })
  @IsOptional()
  @IsString()
  postalCode?: string;

  @ApiPropertyOptional({ example: 'Entregar en portería' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ProcessPaymentDto {
  @ApiProperty({ type: CardPaymentDto })
  @ValidateNested()
  @Type(() => CardPaymentDto)
  card!: CardPaymentDto;

  @ApiProperty({ type: DeliveryPaymentDto })
  @ValidateNested()
  @Type(() => DeliveryPaymentDto)
  delivery!: DeliveryPaymentDto;
}
