import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsUUID, MaxLength, Min } from 'class-validator';
import { PaymentMethod, PaymentType } from '../../../generated/prisma/enums.js';

export class CreatePaymentDto {
  @ApiProperty() @IsUUID() bookingId!: string;
  @ApiProperty({ enum: Object.values(PaymentType) }) @IsEnum(PaymentType) type!: (typeof PaymentType)[keyof typeof PaymentType];
  @ApiProperty({ enum: Object.values(PaymentMethod) }) @IsEnum(PaymentMethod) method!: (typeof PaymentMethod)[keyof typeof PaymentMethod];
  @ApiProperty({ example: 25.5 }) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) amount!: number;
  @ApiPropertyOptional({ maxLength: 255 }) @IsOptional() @MaxLength(255) externalReference?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() originalPaymentId?: string;
}
