import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service.js';
import { CreateScheduleDto } from './dto/create-schedule.dto.js';
import { UpdateScheduleDto } from './dto/update-schedule.dto.js';

@Injectable()
export class SchedulesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateScheduleDto) {
    if (dto.dayOfWeek < 0 || dto.dayOfWeek > 6)
      throw new BadRequestException('El día debe estar entre 0 y 6');
    if (dto.endTime <= dto.startTime)
      throw new BadRequestException('La hora final debe ser posterior a la hora inicial');

    const data = await this.prisma.schedule.create({
      data: {
        employeeId: dto.employeeId,
        dayOfWeek: dto.dayOfWeek,
        startTime: new Date(`1970-01-01T${dto.startTime}`),
        endTime: new Date(`1970-01-01T${dto.endTime}`),
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveUntil: dto.effectiveUntil ? new Date(dto.effectiveUntil) : null,
        isActive: dto.isActive ?? true,
      },
    });

    return {
      success: true,
      message: 'Horario creado correctamente',
      data,
    };
  }

  async findAll(page = 1, limit = 10, employeeId?: string, dayOfWeek?: number) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where = {
      deletedAt: null,
      ...(employeeId ? { employeeId } : {}),
      ...(dayOfWeek !== undefined ? { dayOfWeek } : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.schedule.findMany({
        where,
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        include: { employee: true },
      }),
      this.prisma.schedule.count({ where }),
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
    const data = await this.prisma.schedule.findFirst({
      where: { id, deletedAt: null },
    });
    if (!data) throw new NotFoundException('Horario no encontrado');

    return {
      success: true,
      message: 'Registro obtenido correctamente',
      data,
    };
  }

  async update(id: string, dto: UpdateScheduleDto) {
    await this.findOne(id);

    const data = await this.prisma.schedule.update({
      where: { id },
      data: dto as never,
    });

    return {
      success: true,
      message: 'Horario actualizado correctamente',
      data,
    };
  }

  async softDelete(id: string) {
    await this.findOne(id);

    await this.prisma.schedule.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
