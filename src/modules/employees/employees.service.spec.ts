import { EmployeesService } from './employees.service.js';

describe('EmployeesService availability', () => {
  it('reports occupied only while a pending or confirmed booking is in progress', async () => {
    const now = new Date();
    const employees = [
      {
        id: 'occupied-employee',
        bookings: [
          {
            startAt: new Date(now.getTime() - 60_000),
            endAt: new Date(now.getTime() + 60_000),
            status: 'pending',
            deletedAt: null,
          },
        ],
      },
      {
        id: 'future-employee',
        bookings: [
          {
            startAt: new Date(now.getTime() + 60_000),
            endAt: new Date(now.getTime() + 120_000),
            status: 'confirmed',
            deletedAt: null,
          },
        ],
      },
      {
        id: 'completed-employee',
        bookings: [
          {
            startAt: new Date(now.getTime() - 60_000),
            endAt: new Date(now.getTime() + 60_000),
            status: 'completed',
            deletedAt: null,
          },
        ],
      },
    ];
    const prisma = {
      employee: {
        findMany: vi.fn().mockResolvedValue(employees),
        count: vi.fn().mockResolvedValue(employees.length),
        findFirst: vi.fn().mockResolvedValue(employees[0]),
      },
      $transaction: vi.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
    };
    const service = new EmployeesService(prisma as never);

    const list = await service.findAll();
    const detail = await service.findOne('occupied-employee');

    expect(list.data.map((employee) => employee.availabilityStatus)).toEqual([
      'occupied',
      'available',
      'available',
    ]);
    expect(detail.data.availabilityStatus).toBe('occupied');
  });
});
