import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../database/prisma/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email, deletedAt: null, status: 'active' },
      include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const permissions = [...new Set(user.roles.flatMap((userRole) =>
      userRole.role.permissions.map(({ permission }) => `${permission.resource}:${permission.action}`),
    ))];

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      permissions,
    });

    const { passwordHash: _, roles: __, ...profile } = user;
    return { success: true, message: 'Inicio de sesión correcto', data: { accessToken, user: profile, permissions } };
  }
}
