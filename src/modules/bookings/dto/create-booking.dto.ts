import { ApiProperty } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsDateString, IsUUID } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty() @IsUUID() userId!: string;
  @ApiProperty() @IsUUID() employeeId!: string;
  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' }) @IsDateString() startAt!: string;
  @ApiProperty({ type: [String], example: ['uuid-service'] }) @IsArray() @ArrayMinSize(1) @IsUUID('4', { each: true }) serviceIds!: string[];
}
