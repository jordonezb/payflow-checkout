import { CHECKOUT_STORAGE_KEY } from '@app/storage';
import { createAppStore } from '@app/store';
import {
  clearError,
  confirmPayment,
  goToStep,
  initiateCheckoutTransaction,
  resetCheckout,
  startCheckoutForProduct,
  syncTransactionAfterReload,
} from '@features/checkout/checkoutSlice';
import { loadProducts } from '@features/products/productsSlice';

describe('Redux Store, Thunks y Resiliencia F5', () => {
  const sampleProduct = {
    id: 'prod-1',
    name: 'Headphones',
    description: 'ANC',
    priceInCents: 18900000,
    currency: 'COP',
    stock: 5,
    imageUrl: '/images/headphones.svg',
  };

  const pendingTx = {
    id: 'tx-1',
    reference: 'PF-100',
    productId: 'prod-1',
    customerId: 'cust-1',
    quantity: 1,
    amountInCents: 18900000,
    baseFeeInCents: 350000,
    deliveryFeeInCents: 1200000,
    totalInCents: 20450000,
    currency: 'COP',
    status: 'PENDING' as const,
    customer: {
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      phone: '3001234567',
    },
  };

  beforeEach(() => {
    window.localStorage.clear();
    jest.restoreAllMocks();
  });

  it('debería hidratar progreso tras F5 y evitar duplicar transacción PENDING', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => pendingTx,
    }) as unknown as typeof fetch;

    const store1 = createAppStore();
    store1.dispatch(startCheckoutForProduct({ product: sampleProduct, quantity: 1 }));

    await store1.dispatch(
      initiateCheckoutTransaction({
        productId: sampleProduct.id,
        quantity: 1,
        customer: { fullName: 'Jane Doe', email: 'jane@example.com', phone: '3001234567' },
        delivery: { address: 'Calle 100', city: 'Bogota' },
        cardMeta: {
          brand: 'VISA',
          lastFour: '4242',
          cardHolder: 'JANE DOE',
          expMonth: '12',
          expYear: '29',
          installments: 1,
        },
      }),
    );

    expect(store1.getState().checkout.step).toBe(3);

    // Simula F5 creando nuevo store hidratado desde localStorage
    const storeAfterF5 = createAppStore();
    expect(storeAfterF5.getState().checkout.step).toBe(3);
    expect(storeAfterF5.getState().checkout.transaction?.id).toBe('tx-1');

    // Reconfirmar Paso 2 tras F5 con mismo producto/cantidad/email no dispara nuevo POST
    await storeAfterF5.dispatch(
      initiateCheckoutTransaction({
        productId: sampleProduct.id,
        quantity: 1,
        customer: { fullName: 'Jane Doe', email: 'JANE@EXAMPLE.COM', phone: '3001234567' },
        delivery: { address: 'Calle 100', city: 'Bogota' },
        cardMeta: {
          brand: 'VISA',
          lastFour: '4242',
          cardHolder: 'JANE DOE',
          expMonth: '12',
          expYear: '29',
          installments: 1,
        },
      }),
    );
    expect(global.fetch).toHaveBeenCalledTimes(1);

    storeAfterF5.dispatch(goToStep(2));
    storeAfterF5.dispatch(clearError());
    storeAfterF5.dispatch(resetCheckout());
    expect(window.localStorage.getItem(CHECKOUT_STORAGE_KEY)).toBeNull();
  });

  it('confirmPayment debería hacer fallback a GET /transactions/:id ante error 502 o 503', async () => {
    const errorTx = { ...pendingTx, status: 'ERROR' as const, statusMessage: 'Gateway timeout' };

    global.fetch = jest
      .fn()
      // 1. POST /pay responde 502 PAYMENT_FAILED
      .mockResolvedValueOnce({
        ok: false,
        status: 502,
        json: async () => ({ message: 'Gateway timeout', code: 'PAYMENT_FAILED' }),
      })
      // 2. Fallback GET /transactions/:id retorna estado ERROR desde BD
      .mockResolvedValueOnce({
        ok: true,
        json: async () => errorTx,
      })
      // 3. POST /pay responde 503 y también falla fallback
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({ message: 'Service unavailable' }),
      })
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) }) as unknown as typeof fetch;

    const store = createAppStore();
    await store.dispatch(
      confirmPayment({
        transactionId: 'tx-1',
        payload: {
          card: {
            number: '4242424242424242',
            cvc: '123',
            expMonth: '12',
            expYear: '29',
            cardHolder: 'JANE DOE',
            installments: 1,
          },
          delivery: { address: 'Calle 100', city: 'Bogota' },
        },
      }),
    );

    expect(store.getState().checkout.step).toBe(4);
    expect(store.getState().checkout.transaction?.status).toBe('ERROR');
    expect(store.getState().checkout.transaction?.reference).toBe('PF-100');

    await store.dispatch(
      confirmPayment({
        transactionId: 'tx-1',
        payload: {
          card: {
            number: '4242424242424242',
            cvc: '123',
            expMonth: '12',
            expYear: '29',
            cardHolder: 'JANE DOE',
            installments: 1,
          },
          delivery: { address: 'Calle 100', city: 'Bogota' },
        },
      }),
    );
    expect(store.getState().checkout.error).toBe('Service unavailable');
  });

  it('syncTransactionAfterReload y loadProducts deberían actualizar estado desde API', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ products: [sampleProduct] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...pendingTx, status: 'APPROVED' }),
      }) as unknown as typeof fetch;

    const store = createAppStore();
    await store.dispatch(loadProducts());
    expect(store.getState().products.items).toHaveLength(1);

    await store.dispatch(syncTransactionAfterReload('tx-1'));
    expect(store.getState().checkout.step).toBe(4);
    expect(store.getState().checkout.transaction?.status).toBe('APPROVED');
  });
});
