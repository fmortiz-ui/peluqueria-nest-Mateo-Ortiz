import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBookingDto) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findFirst({ where: { id: dto.userId, deletedAt: null, status: 'active' } });
      if (!user) throw new BadRequestException('El usuario no existe o no está habilitado');

      const completedBookings = await tx.booking.findMany({
        where: { userId: dto.userId, deletedAt: null, status: 'completed' },
        select: {
          totalPrice: true,
          payments: {
            where: { deletedAt: null },
            select: { amount: true, status: true, type: true },
          },
        },
      });
      const outstandingDebt = completedBookings.reduce((totalDebt, booking) => {
        const netPaid = booking.payments.reduce((totalPaid, payment) => {
          if (payment.status !== 'approved') return totalPaid;
          return payment.type === 'refund'
            ? totalPaid.sub(payment.amount)
            : totalPaid.add(payment.amount);
        }, new Prisma.Decimal(0));
        const balance = booking.totalPrice.sub(netPaid);
        return balance.gt(0) ? totalDebt.add(balance) : totalDebt;
      }, new Prisma.Decimal(0));
      if (outstandingDebt.gt(0)) {
        throw new BadRequestException(
          `El usuario tiene una deuda pendiente de ${outstandingDebt.toFixed(2)}`,
        );
      }

      const employee = await tx.employee.findFirst({ where: { id: dto.employeeId, deletedAt: null, status: 'active' } });
      if (!employee) throw new BadRequestException('El empleado no existe o no está activo');

      const links = await tx.employeeService.findMany({
        where: { employeeId: dto.employeeId, isActive: true, serviceId: { in: dto.serviceIds }, service: { status: 'active', deletedAt: null } },
        include: { service: true },
      });
      if (links.length !== new Set(dto.serviceIds).size) throw new BadRequestException('Uno o más servicios no están disponibles para el empleado');

      const duration = links.reduce((sum, link) => sum + (link.customDurationMinutes ?? link.service.durationMinutes), 0);
      const startAt = new Date(dto.startAt);
      if (Number.isNaN(startAt.getTime()) || startAt.getTime() <= Date.now()) throw new BadRequestException('La fecha de inicio no es válida');
      const endAt = new Date(startAt.getTime() + duration * 60_000);

      const conflict = await tx.booking.findFirst({
        where: { employeeId: dto.employeeId, deletedAt: null, status: { in: ['pending', 'confirmed'] }, startAt: { lt: endAt }, endAt: { gt: startAt } },
      });
      if (conflict) throw new ConflictException('El empleado ya tiene una reserva superpuesta');

      const totalPrice = links.reduce((sum, link) => sum.add(link.customPrice ?? link.service.basePrice), new Prisma.Decimal(0));
      const booking = await tx.booking.create({
        data: { userId: dto.userId, employeeId: dto.employeeId, startAt, endAt, totalPrice, status: 'pending', services: { create: links.map((link) => ({ serviceId: link.serviceId, appliedPrice: link.customPrice ?? link.service.basePrice, appliedDurationMinutes: link.customDurationMinutes ?? link.service.durationMinutes })) } },
        include: { services: true },
      });
      return { success: true, message: 'Reserva creada correctamente', data: booking };
    }, { isolationLevel: 'Serializable' });
  }

  async findAll(page = 1, limit = 10) {
    const safePage = Math.max(1, page); const safeLimit = Math.min(100, Math.max(1, limit));
    const where = { deletedAt: null }; const [data, total] = await this.prisma.$transaction([this.prisma.booking.findMany({ where, skip: (safePage - 1) * safeLimit, take: safeLimit, orderBy: { startAt: 'desc' }, include: { user: true, employee: true, services: true } }), this.prisma.booking.count({ where })]);
    return { success: true, message: 'Registros obtenidos correctamente', data, meta: { page: safePage, limit: safeLimit, total, totalPages: Math.ceil(total / safeLimit) } };
  }

  async findOne(id: string) { const data = await this.prisma.booking.findFirst({ where: { id, deletedAt: null }, include: { user: true, employee: true, services: { include: { service: true } }, payments: true } }); if (!data) throw new NotFoundException('Reserva no encontrada'); return { success: true, message: 'Registro obtenido correctamente', data }; }
  async update(id: string, dto: UpdateBookingDto) { await this.findOne(id); const data = await this.prisma.booking.update({ where: { id }, data: dto as never }); return { success: true, message: 'Reserva actualizada correctamente', data }; }
  async softDelete(id: string) { await this.findOne(id); await this.prisma.booking.update({ where: { id }, data: { deletedAt: new Date() } }); }

  async confirm(id: string) {
    const booking = await this.prisma.booking.findFirst({ where: { id, deletedAt: null } });
    if (!booking) throw new NotFoundException('Reserva no encontrada');
    if (booking.status !== 'pending') throw new ConflictException('Solo se puede confirmar una reserva pendiente');
    const data = await this.prisma.booking.update({ where: { id }, data: { status: 'confirmed' } });
    return { success: true, message: 'Reserva confirmada correctamente', data };
  }

  async cancel(id: string, dto: import('./dto/booking-action.dto.js').CancelBookingDto) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findFirst({ where: { id, deletedAt: null } });
      if (!booking) throw new NotFoundException('Reserva no encontrada');
      if (['completed', 'cancelled'].includes(booking.status)) throw new ConflictException('La reserva no puede cancelarse en su estado actual');
      const data = await tx.booking.update({ where: { id }, data: { status: 'cancelled', cancellationReason: dto.reason, cancellationSolution: dto.solution, cancelledAt: new Date() } });
      return { success: true, message: 'Reserva cancelada correctamente', data };
    });
  }

  async reschedule(id: string, dto: import('./dto/booking-action.dto.js').RescheduleBookingDto) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findFirst({ where: { id, deletedAt: null }, include: { services: true } });
      if (!booking) throw new NotFoundException('Reserva no encontrada');
      if (!['pending', 'confirmed'].includes(booking.status)) throw new ConflictException('La reserva no puede reprogramarse en su estado actual');

      const startAt = new Date(dto.startAt);
      if (Number.isNaN(startAt.getTime()) || startAt.getTime() <= Date.now()) throw new BadRequestException('La fecha de reprogramación no es válida');
      const endAt = new Date(startAt.getTime() + (booking.endAt.getTime() - booking.startAt.getTime()));
      const conflict = await tx.booking.findFirst({ where: { employeeId: booking.employeeId, id: { not: id }, deletedAt: null, status: { in: ['pending', 'confirmed'] }, startAt: { lt: endAt }, endAt: { gt: startAt } } });
      if (conflict) throw new ConflictException('El empleado ya tiene una reserva superpuesta');

      const newBooking = await tx.booking.create({
        data: { userId: booking.userId, employeeId: booking.employeeId, startAt, endAt, status: 'pending', totalPrice: booking.totalPrice, requiredDeposit: booking.requiredDeposit, services: { create: booking.services.map((service) => ({ serviceId: service.serviceId, appliedPrice: service.appliedPrice, appliedDurationMinutes: service.appliedDurationMinutes })) } },
        include: { services: true },
      });
      await tx.booking.update({ where: { id }, data: { status: 'cancelled', cancellationReason: dto.reason ?? 'Reprogramación', cancellationSolution: 'reschedule', cancelledAt: new Date(), rescheduledBookingId: newBooking.id } });
      return { success: true, message: 'Reserva reprogramada correctamente', data: newBooking };
    }, { isolationLevel: 'Serializable' });
  }

  async complete(id: string) {
    const booking = await this.prisma.booking.findFirst({ where: { id, deletedAt: null } });
    if (!booking) throw new NotFoundException('Reserva no encontrada');
    if (booking.status !== 'confirmed') throw new ConflictException('Solo se puede completar una reserva confirmada');
    const data = await this.prisma.booking.update({ where: { id }, data: { status: 'completed' } });
    return { success: true, message: 'Reserva completada correctamente', data };
  }

  async markNoShow(id: string) {
    const booking = await this.prisma.booking.findFirst({ where: { id, deletedAt: null } });
    if (!booking) throw new NotFoundException('Reserva no encontrada');
    if (booking.status !== 'confirmed') throw new ConflictException('Solo se puede marcar como inasistencia una reserva confirmada');
    const data = await this.prisma.booking.update({ where: { id }, data: { status: 'no_show' } });
    return { success: true, message: 'Reserva marcada como inasistencia', data };
  }

  async findServices(id: string) {
    await this.findOne(id);
    const data = await this.prisma.bookingService.findMany({
      where: { bookingId: id },
      include: { service: true },
    });
    return { success: true, message: 'Servicios de la reserva obtenidos correctamente', data };
  }
}
