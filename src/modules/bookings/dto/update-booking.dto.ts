import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { CancellationSolution } from '../../../generated/prisma/enums.js';

export class UpdateBookingDto {
  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  cancellationReason?: string;

  @ApiPropertyOptional({ enum: Object.values(CancellationSolution) })
  @IsOptional()
  @IsEnum(CancellationSolution)
  cancellationSolution?: (typeof CancellationSolution)[keyof typeof CancellationSolution];
}
