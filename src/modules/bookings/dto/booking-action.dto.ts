import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { CancellationSolution } from '../../../generated/prisma/enums.js';

export class CancelBookingDto {
  @ApiProperty() @IsString() @MaxLength(255) reason!: string;
  @ApiProperty({ enum: Object.values(CancellationSolution) })
  @IsEnum(CancellationSolution)
  solution!: (typeof CancellationSolution)[keyof typeof CancellationSolution];
}

export class RescheduleBookingDto {
  @ApiProperty({ example: '2026-12-01T12:00:00.000Z' })
  @IsString()
  startAt!: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
