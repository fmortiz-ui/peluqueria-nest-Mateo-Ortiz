# API de reservas y servicios

## Convenciones generales

- Prefijo global: `/api/v1`
- Documentación: `/api/docs`
- Identificadores: UUID
- Recursos REST: sustantivos en plural y `kebab-case`
- Actualizaciones parciales: `PATCH`
- Eliminación lógica: `DELETE`
- Autenticación: Bearer JWT en `/api/v1/auth/login`
- Paginación estándar: `page` y `limit`, con máximo de `100` registros por página
- Política de fechas: UTC
- Importes: decimal con precisión `10,2`

## Respuestas

Las consultas individuales devuelven `success`, `message` y `data`.
Las consultas paginadas incluyen además `meta` con `page`, `limit`, `total` y `totalPages`.
Los errores tienen `success`, `message` y `error.code/details`.

# Endpoints

## Autenticación

| Método | Endpoint | Acción |
|---|---|---|
| POST | `/api/v1/auth/login` | Iniciar sesión y obtener token JWT |

Cuerpo:

```json
{
  "email": "usuario@example.com",
  "password": "contraseña"
}
```

## Usuarios

| Método | Endpoint | Acción |
|---|---|---|
| POST | `/api/v1/users` | Crear usuario |
| GET | `/api/v1/users` | Listar usuarios con paginación |
| GET | `/api/v1/users/:id` | Obtener usuario |
| PATCH | `/api/v1/users/:id` | Actualizar perfil o estado |
| DELETE | `/api/v1/users/:id` | Eliminación lógica |
| GET | `/api/v1/users/:id/roles` | Consultar roles del usuario |
| PUT | `/api/v1/users/:id/roles/:roleId` | Asignar rol |
| DELETE | `/api/v1/users/:id/roles/:roleId` | Retirar rol |

Filtros de listado:

- `page`
- `limit`
- `search`
- `status`: `active`, `inactive`, `blocked`

Nunca se devuelve `passwordHash`.

## Roles

| Método | Endpoint | Acción |
|---|---|---|
| POST | `/api/v1/roles` | Crear rol |
| GET | `/api/v1/roles` | Listar roles con paginación |
| GET | `/api/v1/roles/:id` | Obtener rol y sus relaciones |
| PATCH | `/api/v1/roles/:id` | Actualizar rol |
| DELETE | `/api/v1/roles/:id` | Eliminación lógica |
| PUT | `/api/v1/roles/:id/permissions/:permissionId` | Asignar permiso |
| DELETE | `/api/v1/roles/:id/permissions/:permissionId` | Retirar permiso |

Filtros de listado:

- `page`
- `limit`
- `search`

## Permisos

| Método | Endpoint | Acción |
|---|---|---|
| POST | `/api/v1/permissions` | Crear permiso |
| GET | `/api/v1/permissions` | Listar permisos con paginación |
| GET | `/api/v1/permissions/:id` | Obtener permiso |
| PATCH | `/api/v1/permissions/:id` | Actualizar permiso |
| DELETE | `/api/v1/permissions/:id` | Eliminación lógica |

Filtros de listado:

- `page`
- `limit`
- `search`
- `resource`

## Empleados

| Método | Endpoint | Acción |
|---|---|---|
| POST | `/api/v1/employees` | Crear empleado |
| GET | `/api/v1/employees` | Listar empleados con paginación |
| GET | `/api/v1/employees/:id` | Obtener empleado |
| PATCH | `/api/v1/employees/:id` | Actualizar empleado |
| DELETE | `/api/v1/employees/:id` | Eliminación lógica |
| GET | `/api/v1/employees/:id/services` | Consultar servicios del empleado |
| PUT | `/api/v1/employees/:id/services/:serviceId` | Asignar o actualizar servicio personalizado |
| DELETE | `/api/v1/employees/:id/services/:serviceId` | Retirar servicio del empleado |
| GET | `/api/v1/employees/:id/schedules` | Consultar horarios del empleado |
| POST | `/api/v1/employees/:id/schedules` | Crear horario del empleado |
| GET | `/api/v1/employees/:id/bookings` | Consultar reservas del empleado |

Filtros de listado:

- `page`
- `limit`
- `search`: nombre, apellido o especialidad
- `status`: `active`, `inactive`, `on_leave`

## Servicios

| Método | Endpoint | Acción |
|---|---|---|
| POST | `/api/v1/services` | Crear servicio |
| GET | `/api/v1/services` | Listar servicios con paginación |
| GET | `/api/v1/services/:id` | Obtener servicio |
| PATCH | `/api/v1/services/:id` | Actualizar servicio |
| DELETE | `/api/v1/services/:id` | Eliminación lógica |
| GET | `/api/v1/services/:id/employees` | Consultar empleados que ofrecen el servicio |

Filtros de listado:

- `page`
- `limit`
- `search`
- `status`: `active`, `inactive`

Los precios y duraciones ya aplicados a reservas no se modifican retroactivamente.

## Horarios

| Método | Endpoint | Acción |
|---|---|---|
| POST | `/api/v1/schedules` | Crear horario |
| GET | `/api/v1/schedules` | Listar horarios con paginación |
| GET | `/api/v1/schedules/:id` | Obtener horario |
| PATCH | `/api/v1/schedules/:id` | Actualizar horario |
| DELETE | `/api/v1/schedules/:id` | Eliminación lógica |

Filtros de listado:

- `page`
- `limit`
- `employeeId`
- `dayOfWeek`: número de `0` a `6`

## Reservas

| Método | Endpoint | Acción |
|---|---|---|
| POST | `/api/v1/bookings` | Crear reserva |
| GET | `/api/v1/bookings` | Listar reservas con paginación |
| GET | `/api/v1/bookings/:id` | Obtener reserva |
| PATCH | `/api/v1/bookings/:id` | Actualización parcial restringida |
| DELETE | `/api/v1/bookings/:id` | Eliminación lógica |
| POST | `/api/v1/bookings/:id/confirmation` | Confirmar reserva |
| POST | `/api/v1/bookings/:id/cancellation` | Cancelar reserva |
| POST | `/api/v1/bookings/:id/rescheduling` | Reprogramar reserva |
| POST | `/api/v1/bookings/:id/completion` | Marcar como completada |
| POST | `/api/v1/bookings/:id/no-show` | Marcar como inasistencia |
| GET | `/api/v1/bookings/:id/services` | Consultar servicios aplicados |
| GET | `/api/v1/bookings/:id/payments` | Consultar pagos de la reserva |
| POST | `/api/v1/bookings/:id/payments` | Registrar pago de la reserva |
| POST | `/api/v1/bookings/:id/refunds` | Registrar reembolso |

Filtros de listado:

- `page`
- `limit`

Estados de reserva:

- `pending`
- `confirmed`
- `completed`
- `cancelled`
- `no_show`

La creación calcula el precio y la duración desde los servicios y sus personalizaciones. No confía en totales enviados por el cliente. Impide reservas superpuestas dentro de una transacción serializable.

## Pagos

| Método | Endpoint | Acción |
|---|---|---|
| POST | `/api/v1/payments` | Registrar pago administrativo |
| GET | `/api/v1/payments` | Listar pagos con paginación |
| GET | `/api/v1/payments/:id` | Obtener pago |

Filtros de listado:

- `page`
- `limit`
- `method`: `cash`, `bank_transfer`, `card`, `other`
- `type`: `deposit`, `final_payment`, `refund`
- `status`: `pending`, `approved`, `rejected`, `refunded`, `partial`

Los registros nacen con estado `pending`. No se aprueba una operación financiera mediante una solicitud del frontend sin confirmación administrativa o de pasarela.

## Auditoría

| Método | Endpoint | Acción |
|---|---|---|
| GET | `/api/v1/audit-logs` | Consultar registros de auditoría |
| GET | `/api/v1/audit-logs/:id` | Obtener registro de auditoría |

Filtros de listado:

- `page`
- `limit`
- `userId`
- `tableName`
- `action`: `INSERT`, `UPDATE`, `DELETE`

Los registros de auditoría son inmutables mediante la API pública; no tienen actualización ni eliminación.

# Declaración de uso de IA

Este proyecto fue generado y asistido con una herramienta de programación basada en inteligencia artificial integrada en VS Code.

- Asistente utilizado: GitHub Copilot
- Modelo informado por el entorno: MAI Code 2 Flash
- Tipo de asistencia: generación de estructura NestJS, implementación en TypeScript, diseño de modelos Prisma, documentación, corrección de tipos y pruebas

La IA se utilizó como herramienta de asistencia técnica. Las decisiones finales, credenciales, despliegue y aprobación de cambios sobre datos reales deben ser revisadas y ejecutadas por una persona responsable.

## Alcance del trabajo asistido

La asistencia cubrió:

- Arquitectura NestJS modular
- Prisma ORM con PostgreSQL
- Migración inicial
- Validación con `class-validator`
- Swagger/OpenAPI
- JWT
- Gestión de relaciones y operaciones REST
- Prevención básica de reservas superpuestas
- Respuestas y manejo centralizado de errores
- Pruebas unitarias con Vitest

## Limitaciones

- JWT y permisos deben ser aplicados como guards en los controladores administrativos antes de producción.
- No se conectó una pasarela de pagos real.
- Los registros financieros siguen una política administrativa conservadora.
- Las claves reales no deben almacenarse en archivos versionados.
- Las migraciones deben revisarse y probarse contra una copia antes de desplegarse.
