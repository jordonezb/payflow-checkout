import { err, ok } from '../../domain/common/result';
import { Product } from '../../domain/entities/product.entity';
import { Transaction } from '../../domain/entities/transaction.entity';
import { PaymentGatewayError, PersistenceError } from '../../domain/errors/domain.error';
import { CheckoutConfigPort } from '../../domain/ports/checkout-config.port';
import { PaymentGatewayPort } from '../../domain/ports/payment-gateway.port';
import { ProductRepositoryPort } from '../../domain/ports/product.repository.port';
import { TransactionRepositoryPort } from '../../domain/ports/transaction.repository.port';
import { CreateCheckoutTransactionUseCase } from './create-checkout-transaction.use-case';
import { GetProductByIdUseCase } from './get-product-by-id.use-case';
import { GetProductsUseCase } from './get-products.use-case';
import { GetTransactionStatusUseCase } from './get-transaction-status.use-case';

describe('Casos de Uso (Application Layer)', () => {
  const sampleProduct = new Product({
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Headphones',
    description: 'Studio ANC',
    priceInCents: 18900000,
    currency: 'COP',
    stock: 5,
    imageUrl: '/images/headphones.svg',
  });

  const sampleTx = new Transaction({
    id: 'tx-1',
    reference: 'PF-123',
    productId: sampleProduct.id,
    customerId: 'cust-1',
    quantity: 1,
    productAmountInCents: 18900000,
    baseFeeInCents: 350000,
    deliveryFeeInCents: 1200000,
    totalInCents: 20450000,
    currency: 'COP',
    status: 'PENDING',
    externalTransactionId: 'ext-1',
    cardBrand: 'VISA',
    cardLastFour: '4242',
  });

  const baseInput = {
    productId: sampleProduct.id,
    quantity: 1,
    customer: { fullName: 'Jane Doe', email: 'jane@example.com', phone: '3001234567' },
    delivery: { address: 'Calle 100 # 15-20', city: 'Bogota' },
    card: {
      number: '4242424242424242',
      cvc: '123',
      expMonth: '12',
      expYear: '29',
      cardHolder: 'JANE DOE',
      installments: 1,
    },
  };

  let productRepo: jest.Mocked<ProductRepositoryPort>;
  let txRepo: jest.Mocked<TransactionRepositoryPort>;
  let paymentGateway: jest.Mocked<PaymentGatewayPort>;
  let configPort: jest.Mocked<CheckoutConfigPort>;

  beforeEach(() => {
    productRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      decrementStockAtomic: jest.fn(),
    };
    txRepo = {
      createPending: jest.fn(),
      findById: jest.fn(),
      findByReference: jest.fn(),
      updateStatus: jest.fn(),
    };
    paymentGateway = {
      getAcceptanceToken: jest.fn(),
      tokenizeCard: jest.fn(),
      createTransaction: jest.fn(),
      getTransactionStatus: jest.fn(),
    };
    configPort = {
      getBaseFeeInCents: jest.fn().mockReturnValue(350000),
      getDeliveryFeeInCents: jest.fn().mockReturnValue(1200000),
      getPollingAttempts: jest.fn().mockReturnValue(2),
      getPollingDelayMs: jest.fn().mockReturnValue(0),
    };
  });

  it('GetProductsUseCase y GetProductByIdUseCase manejan éxito y errores ROP', async () => {
    const getAll = new GetProductsUseCase(productRepo);
    productRepo.findAll.mockResolvedValue(ok([sampleProduct]));
    expect((await getAll.execute()).isOk).toBe(true);

    const getById = new GetProductByIdUseCase(productRepo);
    productRepo.findById.mockResolvedValue(ok(null));
    const notFound = await getById.execute('missing');
    expect(notFound.isErr).toBe(true);
    if (notFound.isErr) expect(notFound.error.code).toBe('PRODUCT_NOT_FOUND');

    productRepo.findById.mockResolvedValue(err(new PersistenceError('db fail')));
    expect((await getById.execute('id')).isErr).toBe(true);

    productRepo.findById.mockResolvedValue(ok(sampleProduct));
    expect((await getById.execute(sampleProduct.id)).isOk).toBe(true);
  });

  it('CreateCheckoutTransactionUseCase rechaza errores previos y errores de BD/pasarela', async () => {
    const useCase = new CreateCheckoutTransactionUseCase(
      productRepo,
      txRepo,
      paymentGateway,
      configPort,
    );

    expect((await useCase.execute({ ...baseInput, quantity: 0 })).isErr).toBe(true);
    expect(
      (
        await useCase.execute({
          ...baseInput,
          card: { ...baseInput.card, number: '4242424242424241' },
        })
      ).isErr,
    ).toBe(true);

    productRepo.findById.mockResolvedValueOnce(err(new PersistenceError('db fail')));
    expect((await useCase.execute(baseInput)).isErr).toBe(true);

    productRepo.findById.mockResolvedValueOnce(ok(null));
    expect((await useCase.execute(baseInput)).isErr).toBe(true);

    productRepo.findById.mockResolvedValueOnce(
      ok(new Product({ ...sampleProduct, stock: 0 })),
    );
    const noStock = await useCase.execute(baseInput);
    expect(noStock.isErr).toBe(true);
    if (noStock.isErr) expect(noStock.error.code).toBe('INSUFFICIENT_STOCK');

    productRepo.findById.mockResolvedValue(ok(sampleProduct));
    txRepo.createPending.mockResolvedValueOnce(err(new PersistenceError('tx insert fail')));
    expect((await useCase.execute(baseInput)).isErr).toBe(true);
  });

  it('CreateCheckoutTransactionUseCase maneja fallos de tokenización, creación y descuento atómico', async () => {
    const useCase = new CreateCheckoutTransactionUseCase(
      productRepo,
      txRepo,
      paymentGateway,
      configPort,
    );

    productRepo.findById.mockResolvedValue(ok(sampleProduct));
    txRepo.createPending.mockResolvedValue(ok(sampleTx));
    txRepo.updateStatus.mockResolvedValue(ok(new Transaction({ ...sampleTx, status: 'ERROR' })));

    paymentGateway.getAcceptanceToken.mockResolvedValue(ok('acc'));
    paymentGateway.tokenizeCard.mockResolvedValueOnce(err(new PaymentGatewayError('tok fail')));
    expect((await useCase.execute(baseInput)).isOk).toBe(true);

    paymentGateway.tokenizeCard.mockResolvedValue(ok('tok'));
    paymentGateway.createTransaction.mockResolvedValueOnce(
      err(new PaymentGatewayError('create fail')),
    );
    expect((await useCase.execute(baseInput)).isOk).toBe(true);

    paymentGateway.createTransaction.mockResolvedValue(
      ok({ externalTransactionId: 'ext-1', status: 'APPROVED' }),
    );
    productRepo.decrementStockAtomic.mockResolvedValueOnce(err(new PersistenceError('dec err')));
    expect((await useCase.execute(baseInput)).isErr).toBe(true);

    productRepo.decrementStockAtomic.mockResolvedValueOnce(ok(false));
    expect((await useCase.execute(baseInput)).isOk).toBe(true);
  });

  it('CreateCheckoutTransactionUseCase completa APPROVED y realiza polling cuando PENDING', async () => {
    const useCase = new CreateCheckoutTransactionUseCase(
      productRepo,
      txRepo,
      paymentGateway,
      configPort,
    );
    const approvedTx = new Transaction({ ...sampleTx, status: 'APPROVED' });

    productRepo.findById.mockResolvedValue(ok(sampleProduct));
    txRepo.createPending.mockResolvedValue(ok(sampleTx));
    paymentGateway.getAcceptanceToken.mockResolvedValue(ok('acc-token'));
    paymentGateway.tokenizeCard.mockResolvedValue(ok('tok-card'));
    paymentGateway.createTransaction.mockResolvedValueOnce(
      ok({ externalTransactionId: 'ext-1', status: 'APPROVED' }),
    );
    productRepo.decrementStockAtomic.mockResolvedValue(ok(true));
    txRepo.updateStatus.mockResolvedValue(ok(approvedTx));

    const result = await useCase.execute(baseInput);
    expect(result.isOk).toBe(true);

    // Polling con delay > 0 y error intermedio
    configPort.getPollingDelayMs.mockReturnValue(1);
    paymentGateway.createTransaction.mockResolvedValueOnce(
      ok({ externalTransactionId: 'ext-1', status: 'PENDING', statusMessage: 'waiting' }),
    );
    paymentGateway.getTransactionStatus
      .mockResolvedValueOnce(err(new PaymentGatewayError('timeout')))
      .mockResolvedValueOnce(ok({ externalTransactionId: 'ext-1', status: 'DECLINED' }));
    txRepo.updateStatus.mockResolvedValueOnce(
      ok(new Transaction({ ...sampleTx, status: 'DECLINED' })),
    );

    const polled = await useCase.execute(baseInput);
    expect(polled.isOk).toBe(true);
  });

  it('GetTransactionStatusUseCase cubre errores, ya resuelta, gateway error, PENDING y APPROVED', async () => {
    const useCase = new GetTransactionStatusUseCase(txRepo, paymentGateway, productRepo);

    txRepo.findById.mockResolvedValueOnce(err(new PersistenceError('db fail')));
    expect((await useCase.execute('tx-1')).isErr).toBe(true);

    txRepo.findById.mockResolvedValueOnce(ok(null));
    expect((await useCase.execute('missing')).isErr).toBe(true);

    const alreadyApproved = new Transaction({ ...sampleTx, status: 'APPROVED' });
    txRepo.findById.mockResolvedValueOnce(ok(alreadyApproved));
    expect((await useCase.execute('tx-1')).isOk).toBe(true);

    txRepo.findById.mockResolvedValue(ok(sampleTx));
    paymentGateway.getTransactionStatus.mockResolvedValueOnce(
      err(new PaymentGatewayError('gw down')),
    );
    expect((await useCase.execute('tx-1')).isOk).toBe(true);

    paymentGateway.getTransactionStatus.mockResolvedValueOnce(
      ok({ externalTransactionId: 'ext-1', status: 'PENDING' }),
    );
    expect((await useCase.execute('tx-1')).isOk).toBe(true);

    paymentGateway.getTransactionStatus.mockResolvedValueOnce(
      ok({ externalTransactionId: 'ext-1', status: 'APPROVED' }),
    );
    productRepo.decrementStockAtomic.mockResolvedValue(ok(true));
    txRepo.updateStatus.mockResolvedValue(ok(alreadyApproved));
    const resolved = await useCase.execute('tx-1');
    expect(resolved.isOk).toBe(true);
  });
});
