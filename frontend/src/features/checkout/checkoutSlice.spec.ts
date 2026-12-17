import { createAppStore } from '../../app/store';
import { CHECKOUT_STORAGE_KEY } from '../../app/storage';
import {
  clearSubmitError,
  goToStep,
  processCheckoutPayment,
  resetCheckout,
  savePaymentAndDeliveryStep,
  setQuantity,
  startCheckoutForProduct,
} from './checkoutSlice';
import { loadProducts } from '../products/productsSlice';

describe('Redux Store y Slices (Resiliencia F5)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.restoreAllMocks();
  });

  it('debería sincronizar progreso del checkout en localStorage y restaurar tras recarga F5', () => {
    const store1 = createAppStore();
    store1.dispatch(startCheckoutForProduct({ productId: 'prod-1', quantity: 2 }));
    store1.dispatch(setQuantity(3));
    store1.dispatch(
      savePaymentAndDeliveryStep({
        delivery: {
          fullName: 'Jane Doe',
          email: 'jane@example.com',
          phone: '3001234567',
          address: 'Calle 100',
          city: 'Bogota',
        },
        cardMeta: {
          cardHolder: 'JANE DOE',
          expMonth: '12',
          expYear: '29',
          installments: 3,
          brand: 'VISA',
          lastFour: '4242',
        },
      }),
    );

    expect(store1.getState().checkout.step).toBe(3);

    // Simula recarga de página (F5) creando un nuevo store hidratado desde localStorage
    const storeAfterF5 = createAppStore();
    expect(storeAfterF5.getState().checkout.step).toBe(3);
    expect(storeAfterF5.getState().checkout.selectedProductId).toBe('prod-1');
    expect(storeAfterF5.getState().checkout.quantity).toBe(3);
    expect(storeAfterF5.getState().checkout.cardMeta.lastFour).toBe('4242');

    storeAfterF5.dispatch(goToStep(2));
    storeAfterF5.dispatch(clearSubmitError());
    storeAfterF5.dispatch(resetCheckout());
    expect(window.localStorage.getItem(CHECKOUT_STORAGE_KEY)).toBeNull();
  });

  it('debería ejecutar thunks de productos y pagos contra API', async () => {
    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          products: [
            {
              id: 'prod-1',
              name: 'Headphones',
              description: 'ANC',
              priceInCents: 18900000,
              currency: 'COP',
              stock: 5,
              imageUrl: '/images/headphones.svg',
            },
          ],
          fees: { baseFeeInCents: 350000, deliveryFeeInCents: 1200000, currency: 'COP' },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'tx-1',
          reference: 'PF-1',
          productId: 'prod-1',
          quantity: 1,
          productAmountInCents: 18900000,
          baseFeeInCents: 350000,
          deliveryFeeInCents: 1200000,
          totalInCents: 20450000,
          currency: 'COP',
          status: 'APPROVED',
          cardBrand: 'VISA',
          cardLastFour: '4242',
        }),
      });

    global.fetch = mockFetch as unknown as typeof fetch;

    const store = createAppStore();
    await store.dispatch(loadProducts());
    expect(store.getState().products.items).toHaveLength(1);

    await store.dispatch(
      processCheckoutPayment({
        productId: 'prod-1',
        quantity: 1,
        customer: { fullName: 'Jane', email: 'j@e.com', phone: '3001234567' },
        delivery: { address: 'Calle 1', city: 'Bogota' },
        card: {
          number: '4242424242424242',
          cvc: '123',
          expMonth: '12',
          expYear: '29',
          cardHolder: 'JANE',
          installments: 1,
        },
      }),
    );

    expect(store.getState().checkout.step).toBe(4);
    expect(store.getState().checkout.transactionResult?.status).toBe('APPROVED');
  });
});
