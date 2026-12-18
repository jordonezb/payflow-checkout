import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DomainError, err, ok } from '@domain/common/result';
import { Product } from '@domain/entities/product.entity';
import { Transaction } from '@domain/entities/transaction.entity';
import { EnvCheckoutConfigAdapter } from '@infrastructure/config/env-checkout-config.adapter';
import { HealthController } from '@infrastructure/http/controllers/health.controller';
import { ProductsController } from '@infrastructure/http/controllers/products.controller';
import { TransactionsController } from '@infrastructure/http/controllers/transactions.controller';
import { CreateTransactionDto } from '@infrastructure/http/dtos/create-transaction.dto';
import { ProcessPaymentDto } from '@infrastructure/http/dtos/process-payment.dto';

describe('Controladores REST y DTOs (HTTP Layer)', () => {
  const sampleProduct = new Product({
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Headphones',
    description: 'Studio ANC',
    priceInCents: 18900000,
    currency: 'COP',
    stock: 4,
    imageUrl: '/images/headphones.svg',
  });

  const sampleTx = new Transaction({
    id: '22222222-2222-4222-8222-222222222201',
    reference: 'PF-123',
    productId: sampleProduct.id,
    customerId: 'c1',
    quantity: 1,
    amountInCents: 18900000,
    baseFeeInCents: 350000,
    deliveryFeeInCents: 1200000,
    totalInCents: 20450000,
    currency: 'COP',
    status: 'PENDING',
  });

  const mockConfig = {
    getBaseFeeInCents: () => 350000,
    getDeliveryFeeInCents: () => 1200000,
  } as EnvCheckoutConfigAdapter;

  it('CreateTransactionDto y ProcessPaymentDto deberían validar payloads con class-validator', async () => {
    const createDto = plainToInstance(CreateTransactionDto, {
      productId: sampleProduct.id,
      quantity: 1,
      customer: { fullName: 'Jane Doe', email: 'jane@example.com', phone: '3001234567' },
    });
    expect(await validate(createDto)).toHaveLength(0);

    const payDto = plainToInstance(ProcessPaymentDto, {
      card: {
        number: '4242424242424242',
        cvc: '123',
        expMonth: '12',
        expYear: '29',
        cardHolder: 'JANE DOE',
        installments: 1,
      },
      delivery: {
        address: 'Calle 100 # 15-20',
        city: 'Bogota',
      },
    });
    expect(await validate(payDto)).toHaveLength(0);

    const shortHolderDto = plainToInstance(ProcessPaymentDto, {
      card: {
        number: '4242424242424242',
        cvc: '123',
        expMonth: '12',
        expYear: '29',
        cardHolder: 'JANE',
        installments: 1,
      },
      delivery: {
        address: 'Calle 100 # 15-20',
        city: 'Bogota',
      },
    });
    expect((await validate(shortHolderDto)).length).toBeGreaterThan(0);
  });

  it('HealthController debería responder ok', () => {
    expect(new HealthController().check()).toEqual({ status: 'ok', service: 'payflow-backend' });
  });

  it('ProductsController debería retornar productos y mapear errores ROP', async () => {
    const getProductsUseCase = { execute: jest.fn().mockResolvedValue(ok([sampleProduct])) };
    const getProductByIdUseCase = { execute: jest.fn().mockResolvedValue(ok(sampleProduct)) };

    const controller = new ProductsController(
      getProductsUseCase as never,
      getProductByIdUseCase as never,
      mockConfig,
    );

    const all = await controller.findAll();
    expect(all.products).toHaveLength(1);
    expect(all.fees.baseFeeInCents).toBe(350000);

    getProductsUseCase.execute.mockResolvedValueOnce(err(DomainError.internal('db')));
    await expect(controller.findAll()).rejects.toThrow();

    expect((await controller.findOne(sampleProduct.id)).id).toBe(sampleProduct.id);
    getProductByIdUseCase.execute.mockResolvedValueOnce(err(DomainError.notFound('missing')));
    await expect(controller.findOne(sampleProduct.id)).rejects.toThrow();
  });

  it('TransactionsController debería crear, pagar y consultar transacciones o mapear errores', async () => {
    const createUseCase = { execute: jest.fn().mockResolvedValue(ok(sampleTx)) };
    const payUseCase = {
      execute: jest.fn().mockResolvedValue(ok(new Transaction({ ...sampleTx, status: 'APPROVED' }))),
    };
    const getByIdUseCase = { execute: jest.fn().mockResolvedValue(ok(sampleTx)) };

    const controller = new TransactionsController(
      createUseCase as never,
      payUseCase as never,
      getByIdUseCase as never,
    );

    const created = await controller.create({
      productId: sampleProduct.id,
      quantity: 1,
      customer: { fullName: 'Jane', email: 'jane@example.com', phone: '3001234567' },
    });
    expect(created.status).toBe('PENDING');

    createUseCase.execute.mockResolvedValueOnce(err(DomainError.outOfStock('no stock')));
    await expect(
      controller.create({
        productId: sampleProduct.id,
        quantity: 1,
        customer: { fullName: 'Jane', email: 'jane@example.com', phone: '3001234567' },
      }),
    ).rejects.toThrow();

    const paid = await controller.pay(sampleTx.id, {
      card: {
        number: '4242424242424242',
        cvc: '123',
        expMonth: '12',
        expYear: '29',
        cardHolder: 'JANE DOE',
        installments: 1,
      },
      delivery: { address: 'Calle 100', city: 'Bogota' },
    });
    expect(paid.status).toBe('APPROVED');

    payUseCase.execute.mockResolvedValueOnce(err(DomainError.paymentFailed('gateway err')));
    await expect(
      controller.pay(sampleTx.id, {
        card: {
          number: '4242424242424242',
          cvc: '123',
          expMonth: '12',
          expYear: '29',
          cardHolder: 'JANE DOE',
          installments: 1,
        },
        delivery: { address: 'Calle 100', city: 'Bogota' },
      }),
    ).rejects.toThrow();

    expect((await controller.findOne(sampleTx.id)).id).toBe(sampleTx.id);
    getByIdUseCase.execute.mockResolvedValueOnce(err(DomainError.notFound('missing')));
    await expect(controller.findOne(sampleTx.id)).rejects.toThrow();
  });
});
