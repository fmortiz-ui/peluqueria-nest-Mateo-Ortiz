import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('El correo electrónico ya está registrado');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const { password, ...profile } = dto;
    const user = await this.prisma.user.create({
      data: { ...profile, passwordHash },
    });

    const { passwordHash: _, ...safeUser } = user;
    return { success: true, message: 'Usuario creado correctamente', data: safeUser };
  }

  async findAll(page = 1, limit = 10, search?: string, status?: string) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(status ? { status: status as Prisma.EnumUserStatusFilter['equals'] } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search } },
              { lastName: { contains: search } },
              { email: { contains: search } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      success: true,
      message: 'Registros obtenidos correctamente',
      data: users,
      meta: { page: safePage, limit: safeLimit, total, totalPages: Math.ceil(total / safeLimit) },
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        roles: { include: { role: true } },
      },
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return { success: true, message: 'Registro obtenido correctamente', data: user };
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id);
    const { password, ...profile } = dto;
    const data: Prisma.UserUpdateInput = { ...profile };
    if (password) data.passwordHash = await bcrypt.hash(password, 12);

    const user = await this.prisma.user.update({ where: { id }, data });
    const { passwordHash: _, ...safeUser } = user;
    return { success: true, message: 'Usuario actualizado correctamente', data: safeUser };
  }

  async softDelete(id: string) {
    await this.findOne(id);
    await this.prisma.user.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async assignRole(userId: string, roleId: string) {
    await this.findOne(userId);
    const role = await this.prisma.role.findFirst({ where: { id: roleId, deletedAt: null } });
    if (!role) throw new NotFoundException('Rol no encontrado');
    await this.prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      create: { userId, roleId },
      update: {},
    });
    return { success: true, message: 'Rol asignado correctamente', data: null };
  }

  async removeRole(userId: string, roleId: string) {
    await this.prisma.userRole.deleteMany({ where: { userId, roleId } });
    return { success: true, message: 'Rol retirado correctamente', data: null };
  }

  async findRoles(userId: string) {
    await this.findOne(userId);
    const data = await this.prisma.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
    return { success: true, message: 'Roles obtenidos correctamente', data };
  }
}
