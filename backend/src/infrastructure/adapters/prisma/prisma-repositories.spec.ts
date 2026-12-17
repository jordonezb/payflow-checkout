import { PrismaProductRepository } from './prisma-product.repository';
import { PrismaTransactionRepository } from './prisma-transaction.repository';
import { PrismaService } from './prisma.service';

describe('Repositorios Prisma y PrismaService', () => {
  const mockPrisma = {
    product: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      updateMany: jest.fn(),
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

  it('PrismaService debería conectar y desconectar en los hooks de módulo', async () => {
    const service = new PrismaService();
    const connectSpy = jest.spyOn(service, '$connect').mockResolvedValueOnce();
    const disconnectSpy = jest.spyOn(service, '$disconnect').mockResolvedValueOnce();

    await service.onModuleInit();
    await service.onModuleDestroy();

    expect(connectSpy).toHaveBeenCalledTimes(1);
    expect(disconnectSpy).toHaveBeenCalledTimes(1);
  });

  it('PrismaProductRepository debería cubrir éxito y errores en todos los métodos', async () => {
    const repo = new PrismaProductRepository(mockPrisma);
    const record = {
      id: 'p1',
      name: 'Item',
      description: 'Desc',
      priceInCents: 100000,
      currency: 'COP',
      stock: 4,
      imageUrl: '/img.svg',
    };

    (mockPrisma.product.findMany as jest.Mock).mockResolvedValueOnce([record]);
    expect((await repo.findAll()).isOk).toBe(true);

    (mockPrisma.product.findMany as jest.Mock).mockRejectedValueOnce('string-err');
    expect((await repo.findAll()).isErr).toBe(true);

    (mockPrisma.product.findUnique as jest.Mock).mockResolvedValueOnce(record);
    expect((await repo.findById('p1')).isOk).toBe(true);

    (mockPrisma.product.findUnique as jest.Mock).mockResolvedValueOnce(null);
    const missing = await repo.findById('p1');
    expect(missing.isOk && missing.value).toBeNull();

    (mockPrisma.product.findUnique as jest.Mock).mockRejectedValueOnce(new Error('db'));
    expect((await repo.findById('p1')).isErr).toBe(true);

    (mockPrisma.product.updateMany as jest.Mock).mockResolvedValueOnce({ count: 1 });
    expect((await repo.decrementStockAtomic('p1', 1)).isOk).toBe(true);

    (mockPrisma.product.updateMany as jest.Mock).mockRejectedValueOnce('err');
    expect((await repo.decrementStockAtomic('p1', 1)).isErr).toBe(true);
  });

  it('PrismaTransactionRepository debería cubrir éxito, null y errores en todos los métodos', async () => {
    const repo = new PrismaTransactionRepository(mockPrisma);
    const txRecord = {
      id: 'tx-1',
      reference: 'PF-1',
      productId: 'p1',
      customerId: 'c1',
      quantity: 1,
      productAmountInCents: 100000,
      baseFeeInCents: 350000,
      deliveryFeeInCents: 1200000,
      totalInCents: 1650000,
      currency: 'COP',
      status: 'PENDING',
      externalTransactionId: null,
      statusMessage: null,
      cardBrand: 'VISA',
      cardLastFour: '4242',
      createdAt: new Date(),
      updatedAt: new Date(),
      customer: { fullName: 'Jane', email: 'j@e.com', phone: '3001234567' },
      delivery: { address: 'Calle 1', city: 'Bogota', postalCode: '110111', notes: 'Apt' },
    };

    (mockPrisma.$transaction as jest.Mock).mockImplementationOnce(async (cb) =>
      cb({
        customer: { create: jest.fn().mockResolvedValue({ id: 'c1' }) },
        transaction: { create: jest.fn().mockResolvedValue(txRecord) },
      }),
    );

    const pendingInput = {
      reference: 'PF-1',
      productId: 'p1',
      quantity: 1,
      productAmountInCents: 100000,
      baseFeeInCents: 350000,
      deliveryFeeInCents: 1200000,
      totalInCents: 1650000,
      currency: 'COP',
      cardBrand: 'VISA' as const,
      cardLastFour: '4242',
      customer: { fullName: 'Jane', email: 'j@e.com', phone: '3001234567' },
      delivery: { address: 'Calle 1', city: 'Bogota' },
    };

    expect((await repo.createPending(pendingInput)).isOk).toBe(true);

    (mockPrisma.$transaction as jest.Mock).mockRejectedValueOnce('tx err');
    expect((await repo.createPending(pendingInput)).isErr).toBe(true);

    (mockPrisma.transaction.findUnique as jest.Mock).mockResolvedValueOnce(txRecord);
    expect((await repo.findById('tx-1')).isOk).toBe(true);
    (mockPrisma.transaction.findUnique as jest.Mock).mockResolvedValueOnce(null);
    expect((await repo.findById('tx-1')).isOk).toBe(true);
    (mockPrisma.transaction.findUnique as jest.Mock).mockRejectedValueOnce('err');
    expect((await repo.findById('tx-1')).isErr).toBe(true);

    (mockPrisma.transaction.findUnique as jest.Mock).mockResolvedValueOnce({
      ...txRecord,
      customer: null,
      delivery: null,
    });
    expect((await repo.findByReference('PF-1')).isOk).toBe(true);
    (mockPrisma.transaction.findUnique as jest.Mock).mockResolvedValueOnce(null);
    expect((await repo.findByReference('PF-1')).isOk).toBe(true);
    (mockPrisma.transaction.findUnique as jest.Mock).mockRejectedValueOnce(new Error('ref err'));
    expect((await repo.findByReference('PF-1')).isErr).toBe(true);

    (mockPrisma.transaction.update as jest.Mock).mockResolvedValueOnce({
      ...txRecord,
      status: 'APPROVED',
    });
    expect((await repo.updateStatus('tx-1', 'APPROVED', 'ext-1', 'OK')).isOk).toBe(true);

    (mockPrisma.transaction.update as jest.Mock).mockRejectedValueOnce('fail');
    expect((await repo.updateStatus('tx-1', 'ERROR')).isErr).toBe(true);
  });
});
