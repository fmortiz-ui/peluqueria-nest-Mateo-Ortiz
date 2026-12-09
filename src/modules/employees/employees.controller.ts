import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { EmployeesService } from './employees.service.js';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';
import { EmployeeServiceDto } from './dto/employee-service.dto.js';

@ApiTags('Empleados')
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post()
  create(@Body() dto: CreateEmployeeDto) {
    return this.employeesService.create(dto);
  }

  @Get()
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false })
  findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 10,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.employeesService.findAll(page, limit, search, status);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.employeesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateEmployeeDto) {
    return this.employeesService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    await this.employeesService.softDelete(id);
  }

  @Get(':id/services')
  findServices(@Param('id') id: string) {
    return this.employeesService.findServices(id);
  }

  @Put(':id/services/:serviceId')
  assignService(
    @Param('id') id: string,
    @Param('serviceId') serviceId: string,
    @Body() dto: EmployeeServiceDto,
  ) {
    return this.employeesService.assignService(id, serviceId, dto);
  }

  @Delete(':id/services/:serviceId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeService(@Param('id') id: string, @Param('serviceId') serviceId: string): Promise<void> {
    await this.employeesService.removeService(id, serviceId);
  }

  @Get(':id/schedules')
  findSchedules(@Param('id') id: string) {
    return this.employeesService.findSchedules(id);
  }

  @Post(':id/schedules')
  createSchedule(@Param('id') id: string, @Body() dto: import('../schedules/dto/create-schedule.dto.js').CreateScheduleDto) {
    return this.employeesService.createSchedule(id, dto);
  }

  @Get(':id/bookings')
  findBookings(@Param('id') id: string) {
    return this.employeesService.findBookings(id);
  }
}
