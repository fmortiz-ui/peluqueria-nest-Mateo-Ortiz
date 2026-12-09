import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma/prisma.service.js';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';

type BookingInterval = {
  startAt: Date;
  endAt: Date;
  status: string;
  deletedAt: Date | null;
};

function getAvailabilityStatus(bookings: BookingInterval[], now: Date): 'available' | 'occupied' {
  return bookings.some(
    (booking) =>
      booking.deletedAt === null &&
      ['pending', 'confirmed'].includes(booking.status) &&
      booking.startAt <= now &&
      booking.endAt > now,
  )
    ? 'occupied'
    : 'available';
}

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateEmployeeDto) {
    const data = await this.prisma.employee.create({ data: dto });

    return { success: true, message: 'Empleado creado correctamente', data };
  }

  async findAll(page = 1, limit = 10, search?: string, status?: string) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const now = new Date();
    const where = {
      deletedAt: null,
      ...(status ? { status: status as 'active' | 'inactive' | 'on_leave' } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search } },
              { lastName: { contains: search } },
              { specialty: { contains: search } },
            ],
          }
        : {}),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.employee.findMany({
        where,
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: true,
          services: true,
          bookings: {
            where: {
              deletedAt: null,
              status: { in: ['pending', 'confirmed'] },
              startAt: { lte: now },
              endAt: { gt: now },
            },
            select: { startAt: true, endAt: true, status: true, deletedAt: true },
          },
        },
      }),
      this.prisma.employee.count({ where }),
    ]);
    const employees = data.map(({ bookings, ...employee }) => ({
      ...employee,
      availabilityStatus: getAvailabilityStatus(bookings, now),
    }));

    return {
      success: true,
      message: 'Registros obtenidos correctamente',
      data: employees,
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  async findOne(id: string) {
    const employee = await this.prisma.employee.findFirst({
      where: { id, deletedAt: null },
      include: {
        user: true,
        services: { include: { service: true } },
        schedules: true,
        bookings: true,
      },
    });
    if (!employee) throw new NotFoundException('Empleado no encontrado');
    const availabilityStatus = getAvailabilityStatus(employee.bookings, new Date());

    return {
      success: true,
      message: 'Registro obtenido correctamente',
      data: { ...employee, availabilityStatus },
    };
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    await this.findOne(id);
    const data = await this.prisma.employee.update({ where: { id }, data: dto });

    return { success: true, message: 'Empleado actualizado correctamente', data };
  }

  async softDelete(id: string) {
    await this.findOne(id);
    await this.prisma.employee.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async findServices(employeeId: string) {
    await this.findOne(employeeId);
    const data = await this.prisma.employeeService.findMany({
      where: { employeeId },
      include: { service: true },
    });
    return { success: true, message: 'Servicios obtenidos correctamente', data };
  }

  async assignService(employeeId: string, serviceId: string, dto: import('./dto/employee-service.dto.js').EmployeeServiceDto) {
    await this.findOne(employeeId);
    const service = await this.prisma.service.findFirst({ where: { id: serviceId, deletedAt: null } });
    if (!service) throw new NotFoundException('Servicio no encontrado');

    const data = await this.prisma.employeeService.upsert({
      where: { employeeId_serviceId: { employeeId, serviceId } },
      create: {
        employeeId,
        serviceId,
        customPrice: dto.customPrice === undefined ? null : new Prisma.Decimal(dto.customPrice),
        customDurationMinutes: dto.customDurationMinutes,
        isActive: dto.isActive ?? true,
      },
      update: {
        customPrice: dto.customPrice === undefined ? undefined : new Prisma.Decimal(dto.customPrice),
        customDurationMinutes: dto.customDurationMinutes,
        isActive: dto.isActive,
      },
    });
    return { success: true, message: 'Servicio asignado correctamente', data };
  }

  async removeService(employeeId: string, serviceId: string) {
    await this.prisma.employeeService.deleteMany({ where: { employeeId, serviceId } });
    return { success: true, message: 'Servicio retirado correctamente', data: null };
  }

  async findSchedules(employeeId: string) {
    await this.findOne(employeeId);
    const data = await this.prisma.schedule.findMany({
      where: { employeeId, deletedAt: null },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
    return { success: true, message: 'Horarios obtenidos correctamente', data };
  }

  async createSchedule(employeeId: string, dto: import('../schedules/dto/create-schedule.dto.js').CreateScheduleDto) {
    await this.findOne(employeeId);
    if (dto.dayOfWeek < 0 || dto.dayOfWeek > 6) throw new BadRequestException('El día debe estar entre 0 y 6');
    if (dto.endTime <= dto.startTime) throw new BadRequestException('La hora final debe ser posterior a la hora inicial');

    const data = await this.prisma.schedule.create({
      data: {
        employeeId,
        dayOfWeek: dto.dayOfWeek,
        startTime: new Date(`1970-01-01T${dto.startTime}`),
        endTime: new Date(`1970-01-01T${dto.endTime}`),
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveUntil: dto.effectiveUntil ? new Date(dto.effectiveUntil) : null,
        isActive: dto.isActive ?? true,
      },
    });
    return { success: true, message: 'Horario creado correctamente', data };
  }

  async findBookings(employeeId: string) {
    await this.findOne(employeeId);
    const data = await this.prisma.booking.findMany({
      where: { employeeId, deletedAt: null },
      orderBy: { startAt: 'desc' },
      include: { user: true, services: { include: { service: true } } },
    });
    return { success: true, message: 'Reservas obtenidas correctamente', data };
  }
}
