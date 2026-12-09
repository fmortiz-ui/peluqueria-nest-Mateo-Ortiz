import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNumber, IsOptional, IsPositive, IsString, MaxLength, Min } from 'class-validator';
import { ServiceStatus } from '../../../generated/prisma/enums.js';

export class CreateServiceDto {
  @ApiProperty({ maxLength: 120 }) @IsString() @MaxLength(120) name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiProperty({ example: 25.50 }) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) basePrice!: number;
  @ApiProperty({ example: 30 }) @IsInt() @IsPositive() durationMinutes!: number;
  @ApiPropertyOptional({ enum: Object.values(ServiceStatus) }) @IsOptional() @IsEnum(ServiceStatus) status?: (typeof ServiceStatus)[keyof typeof ServiceStatus];
}
