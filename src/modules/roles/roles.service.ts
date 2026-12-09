import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateRoleDto) {
    const existing = await this.prisma.role.findUnique({ where: { name: dto.name } });
    if (existing) throw new ConflictException('Ya existe un rol con ese nombre');
    const role = await this.prisma.role.create({ data: dto });
    return { success: true, message: 'Rol creado correctamente', data: role };
  }

  async findAll(page = 1, limit = 10, search?: string) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where = { deletedAt: null, ...(search ? { OR: [{ name: { contains: search } }, { description: { contains: search } }] } : {}) };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.role.findMany({ where, skip: (safePage - 1) * safeLimit, take: safeLimit, include: { permissions: { include: { permission: true } } } }),
      this.prisma.role.count({ where }),
    ]);
    return { success: true, message: 'Registros obtenidos correctamente', data, meta: { page: safePage, limit: safeLimit, total, totalPages: Math.ceil(total / safeLimit) } };
  }

  async findOne(id: string) {
    const role = await this.prisma.role.findFirst({ where: { id, deletedAt: null }, include: { permissions: { include: { permission: true } }, users: { include: { user: true } } } });
    if (!role) throw new NotFoundException('Rol no encontrado');
    return { success: true, message: 'Registro obtenido correctamente', data: role };
  }

  async update(id: string, dto: UpdateRoleDto) {
    await this.findOne(id);
    const role = await this.prisma.role.update({ where: { id }, data: dto });
    return { success: true, message: 'Rol actualizado correctamente', data: role };
  }

  async softDelete(id: string) {
    await this.findOne(id);
    await this.prisma.role.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async assignPermission(roleId: string, permissionId: string) {
    await this.findOne(roleId);
    const permission = await this.prisma.permission.findFirst({ where: { id: permissionId, deletedAt: null } });
    if (!permission) throw new NotFoundException('Permiso no encontrado');
    await this.prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId, permissionId } },
      create: { roleId, permissionId },
      update: {},
    });
    return { success: true, message: 'Permiso asignado correctamente', data: null };
  }

  async removePermission(roleId: string, permissionId: string) {
    await this.prisma.rolePermission.deleteMany({ where: { roleId, permissionId } });
    return { success: true, message: 'Permiso retirado correctamente', data: null };
  }
}
