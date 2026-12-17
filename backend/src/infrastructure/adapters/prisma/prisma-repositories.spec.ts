import { PrismaProductRepository } from '@infrastructure/adapters/prisma/prisma-product.repository';
import { PrismaTransactionRepository } from '@infrastructure/adapters/prisma/prisma-transaction.repository';
import { PrismaService } from '@infrastructure/adapters/prisma/prisma.service';

describe('Repositorios Prisma y PrismaService', () => {
  const mockPrisma = {
    product: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
    transaction: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  } as unknown as PrismaService;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('PrismaService debería conectar y desconectar en hooks de módulo', async () => {
    const service = new PrismaService();
    const connectSpy = jest.spyOn(service, '$connect').mockResolvedValueOnce();
    const disconnectSpy = jest.spyOn(service, '$disconnect').mockResolvedValueOnce();

    await service.onModuleInit();
    await service.onModuleDestroy();

    expect(connectSpy).toHaveBeenCalledTimes(1);
    expect(disconnectSpy).toHaveBeenCalledTimes(1);
  });

  it('PrismaProductRepository debería cubrir findAll y findById (éxito, null y error)', async () => {
    const repo = new PrismaProductRepository(mockPrisma);
    const record = {
      id: 'p1',
      name: 'Item',
      description: 'Desc',
      priceInCents: 12900000,
      currency: 'COP',
      stock: 4,
      imageUrl: '/images/mouse.svg',
    };

    (mockPrisma.product.findMany as jest.Mock).mockResolvedValueOnce([record]);
    expect((await repo.findAll()).isOk).toBe(true);
    (mockPrisma.product.findMany as jest.Mock).mockRejectedValueOnce(new Error('db'));
    expect((await repo.findAll()).isErr).toBe(true);
    (mockPrisma.product.findMany as jest.Mock).mockRejectedValueOnce('unknown');
    expect((await repo.findAll()).isErr).toBe(true);

    (mockPrisma.product.findUnique as jest.Mock).mockResolvedValueOnce(record);
    expect((await repo.findById('p1')).isOk).toBe(true);
    (mockPrisma.product.findUnique as jest.Mock).mockResolvedValueOnce(null);
    const empty = await repo.findById('p1');
    expect(empty.isOk && empty.value).toBeNull();
    (mockPrisma.product.findUnique as jest.Mock).mockRejectedValueOnce('err');
    expect((await repo.findById('p1')).isErr).toBe(true);
  });

  it('PrismaTransactionRepository debería cubrir upsert cliente, findById, updateStatus y completeApprovedAtomically', async () => {
    const repo = new PrismaTransactionRepository(mockPrisma);
    const now = new Date();
    const txRecord = {
      id: 'tx-1',
      reference: 'PF-1',
      productId: 'p1',
      customerId: 'c1',
      quantity: 1,
      amountInCents: 12900000,
      baseFeeInCents: 350000,
      deliveryFeeInCents: 1200000,
      totalInCents: 14450000,
      currency: 'COP',
      status: 'PENDING' as const,
      externalTransactionId: null,
      statusMessage: null,
      cardBrand: null,
      cardLastFour: null,
      createdAt: now,
      updatedAt: now,
      customer: {
        id: 'c1',
        fullName: 'Jane',
        email: 'jane@example.com',
        phone: '3001234567',
        createdAt: now,
        updatedAt: now,
      },
      delivery: null,
    };

    (mockPrisma.$transaction as jest.Mock).mockImplementationOnce(
      async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          customer: { upsert: jest.fn().mockResolvedValue({ id: 'c1' }) },
          transaction: { create: jest.fn().mockResolvedValue(txRecord) },
        }),
    );

    const created = await repo.createPendingWithCustomerUpsert({
      reference: 'PF-1',
      productId: 'p1',
      quantity: 1,
      amountInCents: 12900000,
      baseFeeInCents: 350000,
      deliveryFeeInCents: 1200000,
      totalInCents: 14450000,
      currency: 'COP',
      customer: { fullName: 'Jane', email: 'jane@example.com', phone: '3001234567' },
    });
    expect(created.isOk).toBe(true);

    (mockPrisma.$transaction as jest.Mock).mockRejectedValueOnce(new Error('upsert fail'));
    expect(
      (
        await repo.createPendingWithCustomerUpsert({
          reference: 'PF-2',
          productId: 'p1',
          quantity: 1,
          amountInCents: 12900000,
          baseFeeInCents: 350000,
          deliveryFeeInCents: 1200000,
          totalInCents: 14450000,
          currency: 'COP',
          customer: { fullName: 'Jane', email: 'jane@example.com', phone: '3001234567' },
        })
      ).isErr,
    ).toBe(true);

    (mockPrisma.transaction.findUnique as jest.Mock).mockResolvedValueOnce(txRecord);
    expect((await repo.findById('tx-1')).isOk).toBe(true);
    (mockPrisma.transaction.findUnique as jest.Mock).mockResolvedValueOnce(null);
    expect((await repo.findById('tx-1')).isOk).toBe(true);
    (mockPrisma.transaction.findUnique as jest.Mock).mockRejectedValueOnce('err');
    expect((await repo.findById('tx-1')).isErr).toBe(true);

    (mockPrisma.transaction.update as jest.Mock).mockResolvedValueOnce({
      ...txRecord,
      status: 'DECLINED',
    });
    expect((await repo.updateStatus({ transactionId: 'tx-1', status: 'DECLINED' })).isOk).toBe(true);
    (mockPrisma.transaction.update as jest.Mock).mockRejectedValueOnce('err');
    expect((await repo.updateStatus({ transactionId: 'tx-1', status: 'ERROR' })).isErr).toBe(true);

    // completeApprovedAtomically éxito
    (mockPrisma.$transaction as jest.Mock).mockImplementationOnce(
      async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          product: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
          delivery: { create: jest.fn().mockResolvedValue({ id: 'd1' }) },
          transaction: {
            update: jest.fn().mockResolvedValue({
              ...txRecord,
              status: 'APPROVED',
              delivery: {
                id: 'd1',
                transactionId: 'tx-1',
                address: 'Calle 1',
                city: 'Bogota',
                postalCode: null,
                notes: null,
                createdAt: now,
              },
            }),
          },
        }),
    );

    const atomicOk = await repo.completeApprovedAtomically({
      transactionId: 'tx-1',
      productId: 'p1',
      quantity: 1,
      externalTransactionId: 'ext-1',
      cardBrand: 'VISA',
      cardLastFour: '4242',
      delivery: { address: 'Calle 1', city: 'Bogota' },
    });
    expect(atomicOk.isOk && atomicOk.value.status).toBe('APPROVED');

    // completeApprovedAtomically sin stock -> rollback OUT_OF_STOCK
    (mockPrisma.$transaction as jest.Mock).mockImplementationOnce(
      async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          product: { updateMany: jest.fn().mockResolvedValue({ count: 0 }) },
        }),
    );
    const atomicOos = await repo.completeApprovedAtomically({
      transactionId: 'tx-1',
      productId: 'p1',
      quantity: 1,
      externalTransactionId: 'ext-1',
      cardBrand: 'VISA',
      cardLastFour: '4242',
      delivery: { address: 'Calle 1', city: 'Bogota' },
    });
    expect(atomicOos.isErr && atomicOos.error.code).toBe('OUT_OF_STOCK');

    // completeApprovedAtomically error inesperado
    (mockPrisma.$transaction as jest.Mock).mockRejectedValueOnce(new Error('db fail'));
    const atomicErr = await repo.completeApprovedAtomically({
      transactionId: 'tx-1',
      productId: 'p1',
      quantity: 1,
      externalTransactionId: 'ext-1',
      cardBrand: 'VISA',
      cardLastFour: '4242',
      delivery: { address: 'Calle 1', city: 'Bogota' },
    });
    expect(atomicErr.isErr && atomicErr.error.code).toBe('INTERNAL_ERROR');
  });
});
