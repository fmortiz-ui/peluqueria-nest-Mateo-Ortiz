import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class CreateScheduleDto {
  @ApiProperty() @IsUUID() employeeId!: string;
  @ApiProperty({ minimum: 0, maximum: 6 }) @IsInt() @Min(0) @Max(6) dayOfWeek!: number;
  @ApiProperty({ example: '09:00:00' }) @IsDateString() startTime!: string;
  @ApiProperty({ example: '18:00:00' }) @IsDateString() endTime!: string;
  @ApiProperty({ example: '2026-12-01' }) @IsDateString() effectiveFrom!: string;
  @ApiPropertyOptional({ example: '2026-12-31' }) @IsOptional() @IsDateString() effectiveUntil?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}
