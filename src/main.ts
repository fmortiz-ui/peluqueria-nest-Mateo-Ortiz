import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule, ObserveInstrument } from './app.module.js';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.enableCors();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Sistema de gestión de reservas y servicios')
    .setDescription(
      'API REST para la administración de usuarios, empleados, roles, permisos, servicios, horarios, reservas, pagos y auditoría.',
    )
    .setVersion('1.0')
    .addServer('/api/v1', 'API versionada')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Ingrese el token obtenido desde POST /api/v1/auth/login.',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('Autenticación', 'Inicio de sesión y emisión de tokens')
    .addTag('Usuarios', 'Gestión de cuentas y roles')
    .addTag('Roles', 'Gestión de roles y permisos')
    .addTag('Permisos', 'Gestión de permisos por recurso y acción')
    .addTag('Empleados', 'Gestión de empleados y sus relaciones')
    .addTag('Servicios', 'Gestión de servicios')
    .addTag('Horarios', 'Disponibilidad de empleados')
    .addTag('Reservas', 'Creación y ciclo de vida de reservas')
    .addTag('Pagos', 'Registro y consulta de operaciones')
    .addTag('Auditoría', 'Consulta de eventos registrados')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    jsonDocumentUrl: 'api/docs-json',
    yamlDocumentUrl: 'api/docs-yaml',
    customSiteTitle: 'Peluquería API - Swagger',
    customCss: '.swagger-ui .topbar { display: none }',
  });

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
