import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma/prisma.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePaymentDto) {
    const data = await this.prisma.payment.create({
      data: {
        bookingId: dto.bookingId,
        type: dto.type,
        method: dto.method,
        status: 'pending',
        amount: new Prisma.Decimal(dto.amount),
        externalReference: dto.externalReference,
        originalPaymentId: dto.originalPaymentId ?? null,
      },
    });

    return {
      success: true,
      message: 'Pago registrado correctamente',
      data,
    };
  }

  async findAll(page = 1, limit = 10, method?: string, type?: string, status?: string) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where = {
      deletedAt: null,
      ...(method ? { method: method as 'cash' | 'bank_transfer' | 'card' | 'other' } : {}),
      ...(type ? { type: type as 'deposit' | 'final_payment' | 'refund' } : {}),
      ...(status ? { status: status as 'pending' | 'approved' | 'rejected' | 'refunded' | 'partial' } : {}),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where,
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      success: true,
      message: 'Registros obtenidos correctamente',
      data,
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  async findOne(id: string) {
    const data = await this.prisma.payment.findFirst({
      where: { id, deletedAt: null },
    });
    if (!data) throw new NotFoundException('Pago no encontrado');
    return {
      success: true,
      message: 'Registro obtenido correctamente',
      data,
    };
  }

  async update(id: string, dto: any) {
    await this.findOne(id);
    if ('status' in dto) delete dto.status;
    const data = await this.prisma.payment.update({
      where: { id },
      data: dto,
    });
    return {
      success: true,
      message: 'Pago actualizado correctamente',
      data,
    };
  }

  async softDelete(id: string) {
    await this.findOne(id);
    await this.prisma.payment.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async findByBooking(bookingId: string) {
    const booking = await this.prisma.booking.findFirst({
      where: { id: bookingId, deletedAt: null },
    });
    if (!booking) throw new NotFoundException('Reserva no encontrada');
    const data = await this.prisma.payment.findMany({
      where: { bookingId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return { success: true, message: 'Pagos obtenidos correctamente', data };
  }

  async refund(bookingId: string, dto: CreatePaymentDto) {
    if (dto.originalPaymentId) {
      const original = await this.prisma.payment.findFirst({
        where: { id: dto.originalPaymentId, bookingId, deletedAt: null },
      });
      if (!original) throw new NotFoundException('Pago original no encontrado');
    }

    const data = await this.prisma.payment.create({
      data: {
        bookingId,
        type: 'refund',
        method: dto.method,
        status: 'pending',
        amount: new Prisma.Decimal(dto.amount),
        externalReference: dto.externalReference,
        originalPaymentId: dto.originalPaymentId,
      },
    });
    return { success: true, message: 'Reembolso registrado como operación pendiente', data };
  }
}
