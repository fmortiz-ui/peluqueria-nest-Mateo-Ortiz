import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service.js';

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    page = 1,
    limit = 10,
    userId?: string,
    tableName?: string,
    action?: string,
  ) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where = {
      ...(userId ? { userId } : {}),
      ...(tableName ? { tableName } : {}),
      ...(action ? { action: action as 'INSERT' | 'UPDATE' | 'DELETE' } : {}),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      }),
      this.prisma.auditLog.count({ where }),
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
    const data = await this.prisma.auditLog.findUnique({
      where: { id },
    });
    if (!data)
      throw new NotFoundException('Registro de auditoría no encontrado');
    return {
      success: true,
      message: 'Registro obtenido correctamente',
      data,
    };
  }
}
