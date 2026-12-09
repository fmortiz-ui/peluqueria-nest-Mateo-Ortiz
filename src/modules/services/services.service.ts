import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma/prisma.service.js';
import { CreateServiceDto } from './dto/create-service.dto.js';
import { UpdateServiceDto } from './dto/update-service.dto.js';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateServiceDto) {
    const data = await this.prisma.service.create({
      data: {
        name: dto.name,
        description: dto.description,
        basePrice: new Prisma.Decimal(dto.basePrice),
        durationMinutes: dto.durationMinutes,
        status: dto.status ?? 'active',
      },
    });

    return {
      success: true,
      message: 'Servicio creado correctamente',
      data,
    };
  }

  async findAll(page = 1, limit = 10, search?: string, status?: string) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where = {
      deletedAt: null,
      ...(status ? { status: status as 'active' | 'inactive' } : {}),
      ...(search ? { name: { contains: search } } : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.service.findMany({
        where,
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        orderBy: { name: 'asc' },
      }),
      this.prisma.service.count({ where }),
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
    const data = await this.prisma.service.findFirst({
      where: { id, deletedAt: null },
      include: { employeeServices: { include: { employee: true } } },
    });

    if (!data) throw new NotFoundException('Servicio no encontrado');

    return {
      success: true,
      message: 'Registro obtenido correctamente',
      data,
    };
  }

  async update(id: string, dto: UpdateServiceDto) {
    await this.findOne(id);

    const data = await this.prisma.service.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.basePrice !== undefined
          ? { basePrice: new Prisma.Decimal(dto.basePrice) }
          : {}),
      },
    });

    return {
      success: true,
      message: 'Servicio actualizado correctamente',
      data,
    };
  }

  async softDelete(id: string) {
    await this.findOne(id);

    await this.prisma.service.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async findEmployees(id: string) {
    await this.findOne(id);
    const data = await this.prisma.employeeService.findMany({
      where: { serviceId: id, isActive: true },
      include: { employee: true },
    });
    return { success: true, message: 'Empleados obtenidos correctamente', data };
  }
}
