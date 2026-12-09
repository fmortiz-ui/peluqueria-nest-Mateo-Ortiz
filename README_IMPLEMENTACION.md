# API de peluquería

## Variables

Copiar `.env.example` a `.env` y completar `DATABASE_URL` y `JWT_SECRET`.

La API usa prefijo global `/api/v1` y Swagger en `/api/docs`.

Las fechas se manejan en UTC. Prisma usa UUID `CHAR(36)`, valores monetarios `DECIMAL(10,2)` y PostgreSQL `TIMESTAMP(3)`.

## Base de datos

1. Crear una base PostgreSQL.
2. Configurar `DATABASE_URL` con el esquema `public`.
3. Ejecutar `npx prisma migrate deploy` en entornos controlados.
4. Para desarrollo: `npx prisma migrate dev --name initial`.

No ejecutar migraciones destructivas en datos existentes sin respaldo y autorización.

## Inicio

```bash
npm install
npm run start:dev
```

## Pruebas

```bash
npm test
npm run test:e2e
```

Los pagos registrados sin pasarela se consideran operaciones administrativas pendientes. No se aprueba un pago únicamente desde el cliente.

## Reglas de reservas

- Solo los usuarios activos sin saldo pendiente en reservas completadas pueden crear una reserva. El saldo se calcula con los pagos aprobados y se descuentan los reembolsos aprobados.
- No se permiten reservas que se superpongan para el mismo empleado; las reservas pendientes y confirmadas ocupan el intervalo.
- Los empleados incluyen `availabilityStatus`: vale `occupied` durante una reserva pendiente o confirmada que esté en curso, y `available` fuera de ese intervalo. Es un estado calculado al consultar, no modifica el estado laboral persistido del empleado.
