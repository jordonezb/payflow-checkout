import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { err, ok } from '../../../domain/common/result';
import { Product } from '../../../domain/entities/product.entity';
import { Transaction } from '../../../domain/entities/transaction.entity';
import {
  PersistenceError,
  ProductNotFoundError,
  TransactionNotFoundError,
  ValidationError,
} from '../../../domain/errors/domain.error';
import { AppConfigService } from '../../config/app.config';
import { CreateCheckoutDto } from '../dtos/create-checkout.dto';
import { HealthController } from './health.controller';
import { ProductsController } from './products.controller';
import { TransactionsController } from './transactions.controller';

describe('Controladores REST y DTOs (HTTP Layer)', () => {
  const sampleProduct = new Product({
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Headphones',
    description: 'Studio',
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
    productAmountInCents: 18900000,
    baseFeeInCents: 350000,
    deliveryFeeInCents: 1200000,
    totalInCents: 20450000,
    currency: 'COP',
    status: 'APPROVED',
    cardBrand: 'VISA',
    cardLastFour: '4242',
  });

  const mockConfig = {
    getBaseFeeInCents: () => 350000,
    getDeliveryFeeInCents: () => 1200000,
  } as AppConfigService;

  it('CreateCheckoutDto debería validar payloads anidados con class-validator', async () => {
    const validDto = plainToInstance(CreateCheckoutDto, {
      productId: sampleProduct.id,
      quantity: 1,
      customer: { fullName: 'Jane Doe', email: 'jane@example.com', phone: '3001234567' },
      delivery: { address: 'Calle 100', city: 'Bogota' },
      card: {
        number: '4242424242424242',
        cvc: '123',
        expMonth: '12',
        expYear: '29',
        cardHolder: 'JANE DOE',
        installments: 1,
      },
    });
    const errors = await validate(validDto);
    expect(errors).toHaveLength(0);
  });

  it('HealthController debería responder ok', () => {
    expect(new HealthController().check()).toEqual({ status: 'ok', service: 'payflow-backend' });
  });

  it('ProductsController debería retornar productos + fees y propagar errores como HttpException', async () => {
    const getProductsUseCase = { execute: jest.fn().mockResolvedValue(ok([sampleProduct])) };
    const getProductByIdUseCase = { execute: jest.fn().mockResolvedValue(ok(sampleProduct)) };

    const controller = new ProductsController(
      getProductsUseCase as never,
      getProductByIdUseCase as never,
      mockConfig,
    );

    const all = await controller.findAll();
    expect(all.products).toHaveLength(1);

    getProductsUseCase.execute.mockResolvedValueOnce(err(new PersistenceError('db err')));
    await expect(controller.findAll()).rejects.toThrow();

    expect((await controller.findOne(sampleProduct.id)).id).toBe(sampleProduct.id);

    getProductByIdUseCase.execute.mockResolvedValueOnce(err(new ProductNotFoundError('missing')));
    await expect(controller.findOne(sampleProduct.id)).rejects.toThrow();
  });

  it('TransactionsController debería crear y consultar transacciones o lanzar HttpException', async () => {
    const createUseCase = { execute: jest.fn().mockResolvedValue(ok(sampleTx)) };
    const statusUseCase = { execute: jest.fn().mockResolvedValue(ok(sampleTx)) };

    const controller = new TransactionsController(
      createUseCase as never,
      statusUseCase as never,
    );

    const payload = {
      productId: sampleProduct.id,
      quantity: 1,
      customer: { fullName: 'Jane', email: 'j@e.com', phone: '3001234567' },
      delivery: { address: 'Calle 1', city: 'Bogota' },
      card: {
        number: '4242424242424242',
        cvc: '123',
        expMonth: '12',
        expYear: '29',
        cardHolder: 'JANE DOE',
        installments: 1,
      },
    };

    expect((await controller.create(payload)).status).toBe('APPROVED');

    createUseCase.execute.mockResolvedValueOnce(err(new ValidationError('invalid card')));
    await expect(controller.create(payload)).rejects.toThrow();

    expect((await controller.findOne(sampleTx.id)).id).toBe(sampleTx.id);

    statusUseCase.execute.mockResolvedValueOnce(err(new TransactionNotFoundError('missing')));
    await expect(controller.findOne(sampleTx.id)).rejects.toThrow();
  });
});
