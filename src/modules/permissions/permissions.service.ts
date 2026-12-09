import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service.js';
import { CreatePermissionDto } from './dto/create-permission.dto.js';
import { UpdatePermissionDto } from './dto/update-permission.dto.js';

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePermissionDto) {
    const existing = await this.prisma.permission.findUnique({ where: { resource_action: { resource: dto.resource, action: dto.action } } });
    if (existing) throw new ConflictException('Ya existe el permiso para ese recurso y acción');
    const permission = await this.prisma.permission.create({ data: dto });
    return { success: true, message: 'Permiso creado correctamente', data: permission };
  }

  async findAll(page = 1, limit = 10, search?: string, resource?: string) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where = { deletedAt: null, ...(resource ? { resource } : {}), ...(search ? { OR: [{ name: { contains: search } }, { resource: { contains: search } }, { action: { contains: search } }] } : {}) };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.permission.findMany({ where, skip: (safePage - 1) * safeLimit, take: safeLimit, orderBy: { resource: 'asc' } }),
      this.prisma.permission.count({ where }),
    ]);
    return { success: true, message: 'Registros obtenidos correctamente', data, meta: { page: safePage, limit: safeLimit, total, totalPages: Math.ceil(total / safeLimit) } };
  }

  async findOne(id: string) {
    const permission = await this.prisma.permission.findFirst({ where: { id, deletedAt: null } });
    if (!permission) throw new NotFoundException('Permiso no encontrado');
    return { success: true, message: 'Registro obtenido correctamente', data: permission };
  }

  async update(id: string, dto: UpdatePermissionDto) {
    await this.findOne(id);
    const permission = await this.prisma.permission.update({ where: { id }, data: dto });
    return { success: true, message: 'Permiso actualizado correctamente', data: permission };
  }

  async softDelete(id: string) {
    await this.findOne(id);
    await this.prisma.permission.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
