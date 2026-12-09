import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { BookingsService } from './bookings.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import { CreatePaymentDto } from '../payments/dto/create-payment.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';
import { CancelBookingDto, RescheduleBookingDto } from './dto/booking-action.dto.js';

@ApiBearerAuth('JWT-auth')
@ApiTags('Reservas')
@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
    private readonly paymentsService: PaymentsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Crear reserva calculando precio y duración en el servidor' })
  create(@Body() dto: CreateBookingDto) {
    return this.bookingsService.create(dto);
  }

  @Get()
  findAll(@Query('page', new ParseIntPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST })) page?: number, @Query('limit', new ParseIntPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST })) limit?: number) {
    return this.bookingsService.findAll(page, limit);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.bookingsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateBookingDto) {
    return this.bookingsService.update(id, dto);
  }

  @Post(':id/confirmation')
  confirm(@Param('id') id: string) {
    return this.bookingsService.confirm(id);
  }

  @Post(':id/cancellation')
  cancel(@Param('id') id: string, @Body() dto: CancelBookingDto) {
    return this.bookingsService.cancel(id, dto);
  }

  @Post(':id/rescheduling')
  reschedule(@Param('id') id: string, @Body() dto: RescheduleBookingDto) {
    return this.bookingsService.reschedule(id, dto);
  }

  @Post(':id/completion')
  complete(@Param('id') id: string) {
    return this.bookingsService.complete(id);
  }

  @Post(':id/no-show')
  markNoShow(@Param('id') id: string) {
    return this.bookingsService.markNoShow(id);
  }

  @Get(':id/payments')
  findPayments(@Param('id') id: string) {
    return this.paymentsService.findByBooking(id);
  }

  @Post(':id/payments')
  createPayment(@Param('id') id: string, @Body() dto: CreatePaymentDto) {
    return this.paymentsService.create({ ...dto, bookingId: id });
  }

  @Post(':id/refunds')
  refund(@Param('id') id: string, @Body() dto: CreatePaymentDto) {
    return this.paymentsService.refund(id, dto);
  }

  @Get(':id/services')
  findServices(@Param('id') id: string) {
    return this.bookingsService.findServices(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    await this.bookingsService.softDelete(id);
  }
}
