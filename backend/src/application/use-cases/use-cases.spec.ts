import { CreateCheckoutTransactionUseCase } from '@application/use-cases/create-checkout-transaction.use-case';
import { GetProductByIdUseCase } from '@application/use-cases/get-product-by-id.use-case';
import { GetProductsUseCase } from '@application/use-cases/get-products.use-case';
import { GetTransactionByIdUseCase } from '@application/use-cases/get-transaction-by-id.use-case';
import { ProcessPaymentUseCase } from '@application/use-cases/process-payment.use-case';
import { DomainError, err, ok } from '@domain/common/result';
import { Customer } from '@domain/entities/customer.entity';
import { Product } from '@domain/entities/product.entity';
import { Transaction } from '@domain/entities/transaction.entity';
import { CheckoutConfigPort } from '@domain/ports/checkout-config.port';
import { PaymentGatewayPort } from '@domain/ports/payment-gateway.port';
import { ProductRepositoryPort } from '@domain/ports/product.repository.port';
import { TransactionRepositoryPort } from '@domain/ports/transaction.repository.port';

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

  const sampleCustomer = new Customer({
    id: 'cust-1',
    fullName: 'Jane Doe',
    email: 'jane@example.com',
    phone: '3001234567',
  });

  const pendingTx = new Transaction({
    id: 'tx-1',
    reference: 'PF-123',
    productId: sampleProduct.id,
    customerId: sampleCustomer.id,
    quantity: 1,
    amountInCents: 18900000,
    baseFeeInCents: 350000,
    deliveryFeeInCents: 1200000,
    totalInCents: 20450000,
    currency: 'COP',
    status: 'PENDING',
    customer: sampleCustomer,
  });

  const validPayInput = {
    transactionId: pendingTx.id,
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
      postalCode: '110111',
      notes: 'Portería',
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
    };
    txRepo = {
      createPendingWithCustomerUpsert: jest.fn(),
      findById: jest.fn(),
      updateStatus: jest.fn(),
      completeApprovedAtomically: jest.fn(),
    };
    paymentGateway = {
      chargeCard: jest.fn(),
    };
    configPort = {
      getBaseFeeInCents: jest.fn().mockReturnValue(350000),
      getDeliveryFeeInCents: jest.fn().mockReturnValue(1200000),
      getPollingAttempts: jest.fn().mockReturnValue(5),
      getPollingDelayMs: jest.fn().mockReturnValue(0),
    };
  });

  it('GetProductsUseCase, GetProductByIdUseCase y GetTransactionByIdUseCase cubren éxito y NOT_FOUND', async () => {
    const getAll = new GetProductsUseCase(productRepo);
    productRepo.findAll.mockResolvedValueOnce(ok([sampleProduct]));
    expect((await getAll.execute()).isOk).toBe(true);

    const getProd = new GetProductByIdUseCase(productRepo);
    productRepo.findById.mockResolvedValueOnce(err(DomainError.internal('db')));
    expect((await getProd.execute('p1')).isErr).toBe(true);
    productRepo.findById.mockResolvedValueOnce(ok(null));
    const prodMissing = await getProd.execute('p1');
    expect(prodMissing.isErr && prodMissing.error.code).toBe('NOT_FOUND');
    productRepo.findById.mockResolvedValueOnce(ok(sampleProduct));
    expect((await getProd.execute(sampleProduct.id)).isOk).toBe(true);

    const getTx = new GetTransactionByIdUseCase(txRepo);
    txRepo.findById.mockResolvedValueOnce(err(DomainError.internal('db')));
    expect((await getTx.execute('tx-1')).isErr).toBe(true);
    txRepo.findById.mockResolvedValueOnce(ok(null));
    const txMissing = await getTx.execute('tx-1');
    expect(txMissing.isErr && txMissing.error.code).toBe('NOT_FOUND');
    txRepo.findById.mockResolvedValueOnce(ok(pendingTx));
    expect((await getTx.execute(pendingTx.id)).isOk).toBe(true);
  });

  it('CreateCheckoutTransactionUseCase valida cantidad, producto, stock y crea PENDING con upsert', async () => {
    const useCase = new CreateCheckoutTransactionUseCase(productRepo, txRepo, configPort);

    const badQty = await useCase.execute({
      productId: sampleProduct.id,
      quantity: 0,
      customer: { fullName: 'Jane', email: 'JANE@EXAMPLE.COM', phone: '3001234567' },
    });
    expect(badQty.isErr && badQty.error.code).toBe('VALIDATION_ERROR');

    productRepo.findById.mockResolvedValueOnce(err(DomainError.internal('db')));
    expect(
      (
        await useCase.execute({
          productId: sampleProduct.id,
          quantity: 1,
          customer: { fullName: 'Jane', email: 'jane@example.com', phone: '3001234567' },
        })
      ).isErr,
    ).toBe(true);

    productRepo.findById.mockResolvedValueOnce(ok(null));
    const notFound = await useCase.execute({
      productId: sampleProduct.id,
      quantity: 1,
      customer: { fullName: 'Jane', email: 'jane@example.com', phone: '3001234567' },
    });
    expect(notFound.isErr && notFound.error.code).toBe('NOT_FOUND');

    productRepo.findById.mockResolvedValueOnce(ok(new Product({ ...sampleProduct, stock: 0 })));
    const oos = await useCase.execute({
      productId: sampleProduct.id,
      quantity: 1,
      customer: { fullName: 'Jane', email: 'jane@example.com', phone: '3001234567' },
    });
    expect(oos.isErr && oos.error.code).toBe('OUT_OF_STOCK');

    productRepo.findById.mockResolvedValueOnce(ok(sampleProduct));
    txRepo.createPendingWithCustomerUpsert.mockResolvedValueOnce(ok(pendingTx));
    const created = await useCase.execute({
      productId: sampleProduct.id,
      quantity: 1,
      customer: { fullName: ' Jane ', email: 'JANE@EXAMPLE.COM ', phone: ' 3001234567 ' },
    });
    expect(created.isOk).toBe(true);
    expect(txRepo.createPendingWithCustomerUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        amountInCents: 18900000,
        baseFeeInCents: 350000,
        deliveryFeeInCents: 1200000,
        totalInCents: 20450000,
        customer: {
          fullName: 'Jane',
          email: 'jane@example.com',
          phone: '3001234567',
        },
      }),
    );
  });

  it('ProcessPaymentUseCase valida Luhn, estado PENDING, cliente y stock antes de cobrar', async () => {
    const useCase = new ProcessPaymentUseCase(txRepo, productRepo, paymentGateway);

    const badCard = await useCase.execute({
      ...validPayInput,
      card: { ...validPayInput.card, number: '4242424242424241' },
    });
    expect(badCard.isErr && badCard.error.code).toBe('VALIDATION_ERROR');

    txRepo.findById.mockResolvedValueOnce(err(DomainError.internal('db')));
    expect((await useCase.execute(validPayInput)).isErr).toBe(true);

    txRepo.findById.mockResolvedValueOnce(ok(null));
    const missing = await useCase.execute(validPayInput);
    expect(missing.isErr && missing.error.code).toBe('NOT_FOUND');

    txRepo.findById.mockResolvedValueOnce(
      ok(new Transaction({ ...pendingTx, status: 'APPROVED' })),
    );
    const invalidState = await useCase.execute(validPayInput);
    expect(invalidState.isErr && invalidState.error.code).toBe('INVALID_STATE');

    txRepo.findById.mockResolvedValueOnce(
      ok(new Transaction({ ...pendingTx, customer: undefined })),
    );
    const missingCustomer = await useCase.execute(validPayInput);
    expect(missingCustomer.isErr && missingCustomer.error.code).toBe('INTERNAL_ERROR');

    txRepo.findById.mockResolvedValueOnce(ok(pendingTx));
    productRepo.findById.mockResolvedValueOnce(err(DomainError.internal('db')));
    expect((await useCase.execute(validPayInput)).isErr).toBe(true);

    txRepo.findById.mockResolvedValueOnce(ok(pendingTx));
    productRepo.findById.mockResolvedValueOnce(ok(null));
    expect((await useCase.execute(validPayInput)).isErr).toBe(true);

    txRepo.findById.mockResolvedValueOnce(ok(pendingTx));
    productRepo.findById.mockResolvedValueOnce(ok(new Product({ ...sampleProduct, stock: 0 })));
    const noStock = await useCase.execute(validPayInput);
    expect(noStock.isErr && noStock.error.code).toBe('OUT_OF_STOCK');
  });

  it('ProcessPaymentUseCase maneja APPROVED (atómico), DECLINED/VOIDED/ERROR y fallo de pasarela', async () => {
    const useCase = new ProcessPaymentUseCase(txRepo, productRepo, paymentGateway);

    txRepo.findById.mockResolvedValue(ok(pendingTx));
    productRepo.findById.mockResolvedValue(ok(sampleProduct));

    // Fallo de pasarela -> actualiza a ERROR y retorna err(PAYMENT_FAILED)
    paymentGateway.chargeCard.mockResolvedValueOnce(err(DomainError.paymentFailed('timeout')));
    txRepo.updateStatus.mockResolvedValueOnce(
      ok(new Transaction({ ...pendingTx, status: 'ERROR' })),
    );
    const gwFail = await useCase.execute(validPayInput);
    expect(gwFail.isErr && gwFail.error.code).toBe('PAYMENT_FAILED');
    expect(txRepo.updateStatus).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'ERROR', cardBrand: 'VISA', cardLastFour: '4242' }),
    );

    // APPROVED -> completeApprovedAtomically
    paymentGateway.chargeCard.mockResolvedValueOnce(
      ok({ externalTransactionId: 'ext-1', status: 'APPROVED', statusMessage: 'OK' }),
    );
    txRepo.completeApprovedAtomically.mockResolvedValueOnce(
      ok(new Transaction({ ...pendingTx, status: 'APPROVED', externalTransactionId: 'ext-1' })),
    );
    const approved = await useCase.execute(validPayInput);
    expect(approved.isOk && approved.value.status).toBe('APPROVED');
    expect(paymentGateway.chargeCard).toHaveBeenCalledWith(
      expect.objectContaining({ customerEmail: 'jane@example.com' }),
    );

    // DECLINED -> updateStatus y retorna ok(updatedTransaction)
    paymentGateway.chargeCard.mockResolvedValueOnce(
      ok({ externalTransactionId: 'ext-2', status: 'DECLINED', statusMessage: 'Insufficient funds' }),
    );
    txRepo.updateStatus.mockResolvedValueOnce(
      ok(new Transaction({ ...pendingTx, status: 'DECLINED' })),
    );
    const declined = await useCase.execute(validPayInput);
    expect(declined.isOk && declined.value.status).toBe('DECLINED');
  });
});
