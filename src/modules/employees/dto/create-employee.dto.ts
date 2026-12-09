import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { EmployeeStatus } from '../../../generated/prisma/enums.js';

export class CreateEmployeeDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() userId?: string;
  @ApiProperty({ maxLength: 100 }) @IsString() @MaxLength(100) firstName!: string;
  @ApiProperty({ maxLength: 100 }) @IsString() @MaxLength(100) lastName!: string;
  @ApiPropertyOptional({ maxLength: 20 }) @IsOptional() @IsString() @MaxLength(20) phone?: string;
  @ApiPropertyOptional({ maxLength: 150 }) @IsOptional() @IsString() @MaxLength(150) specialty?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional({ enum: Object.values(EmployeeStatus) }) @IsOptional() @IsEnum(EmployeeStatus) status?: (typeof EmployeeStatus)[keyof typeof EmployeeStatus];
}
