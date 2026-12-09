import { BadRequestException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

describe('BookingsService', () => {
  const transaction = {
    user: { findFirst: vi.fn() },
    booking: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn() },
    employee: { findFirst: vi.fn() },
    employeeService: { findMany: vi.fn() },
  };
  const prisma = {
    $transaction: vi.fn(
      async (callback: (tx: typeof transaction) => Promise<unknown>) => callback(transaction),
    ),
  };
  let service: BookingsService;

  const dto: CreateBookingDto = {
    userId: 'user-id',
    employeeId: 'employee-id',
    startAt: new Date(Date.now() + 60 * 60_000).toISOString(),
    serviceIds: ['service-id'],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    service = new BookingsService(prisma as never);
    transaction.user.findFirst.mockResolvedValue({ id: dto.userId });
  });

  it('rejects users with an unpaid balance on completed bookings', async () => {
    transaction.booking.findMany.mockResolvedValue([
      {
        totalPrice: new Prisma.Decimal(50),
        payments: [
          { amount: new Prisma.Decimal(20), status: 'approved', type: 'deposit' },
          { amount: new Prisma.Decimal(100), status: 'pending', type: 'final_payment' },
        ],
      },
    ]);

    await expect(service.create(dto)).rejects.toThrow(
      new BadRequestException('El usuario tiene una deuda pendiente de 30.00'),
    );
    expect(transaction.employee.findFirst).not.toHaveBeenCalled();
  });

  it('allows booking when completed bookings are fully paid', async () => {
    transaction.booking.findMany.mockResolvedValue([
      {
        totalPrice: new Prisma.Decimal(50),
        payments: [{ amount: new Prisma.Decimal(50), status: 'approved', type: 'deposit' }],
      },
    ]);
    transaction.booking.findFirst.mockResolvedValue(null);
    transaction.employee.findFirst.mockResolvedValue({ id: dto.employeeId });
    transaction.employeeService.findMany.mockResolvedValue([
      {
        serviceId: dto.serviceIds[0],
        customDurationMinutes: null,
        customPrice: null,
        service: { durationMinutes: 30, basePrice: new Prisma.Decimal(50) },
      },
    ]);
    transaction.booking.create.mockResolvedValue({ id: 'new-booking' });

    const result = await service.create(dto);

    expect(result.data).toEqual({ id: 'new-booking' });
  });
});
