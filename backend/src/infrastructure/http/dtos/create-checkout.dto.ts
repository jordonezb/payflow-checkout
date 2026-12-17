import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class CustomerDto {
  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @ApiProperty({ example: 'jane.doe@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '3001234567' })
  @IsString()
  @Matches(/^\+?\d{7,15}$/, { message: 'El teléfono debe tener entre 7 y 15 dígitos' })
  phone!: string;
}

export class DeliveryDto {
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

  @ApiPropertyOptional({ example: 'Leave with concierge' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CardDto {
  @ApiProperty({ description: 'Número de tarjeta (PAN), validado con Luhn en backend' })
  @IsString()
  @Matches(/^[\d\s]{13,23}$/, { message: 'Formato de tarjeta inválido' })
  number!: string;

  @ApiProperty({ example: '123' })
  @IsString()
  @Matches(/^\d{3,4}$/, { message: 'CVV inválido' })
  cvc!: string;

  @ApiProperty({ example: '12' })
  @IsString()
  @Matches(/^(0[1-9]|1[0-2])$/, { message: 'Mes de expiración inválido (01-12)' })
  expMonth!: string;

  @ApiProperty({ example: '29' })
  @IsString()
  @Matches(/^\d{2}$/, { message: 'Año de expiración inválido (YY)' })
  expYear!: string;

  @ApiProperty({ example: 'JANE DOE' })
  @IsString()
  @IsNotEmpty()
  cardHolder!: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: 36 })
  @IsInt()
  @Min(1)
  @Max(36)
  installments!: number;
}

export class CreateCheckoutDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: 20 })
  @IsInt()
  @Min(1)
  @Max(20)
  quantity!: number;

  @ApiProperty({ type: CustomerDto })
  @ValidateNested()
  @Type(() => CustomerDto)
  customer!: CustomerDto;

  @ApiProperty({ type: DeliveryDto })
  @ValidateNested()
  @Type(() => DeliveryDto)
  delivery!: DeliveryDto;

  @ApiProperty({ type: CardDto })
  @ValidateNested()
  @Type(() => CardDto)
  card!: CardDto;
}
