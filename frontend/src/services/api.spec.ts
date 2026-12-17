import { fetchProductsCatalog, submitCheckoutTransaction } from './api';

describe('API Service', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('debería lanzar error cuando el servidor responde no-ok en catálogo y transacciones', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ message: ['Invalid card', 'Missing city'] }),
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({}),
      }) as unknown as typeof fetch;

    await expect(fetchProductsCatalog()).rejects.toThrow('Unable to load products');

    await expect(
      submitCheckoutTransaction({
        productId: 'p1',
        quantity: 1,
        customer: { fullName: 'J', email: 'j@e.com', phone: '3001234567' },
        delivery: { address: 'C1', city: 'Bog' },
        card: {
          number: '4242',
          cvc: '123',
          expMonth: '12',
          expYear: '29',
          cardHolder: 'J',
          installments: 1,
        },
      }),
    ).rejects.toThrow('Invalid card, Missing city');

    await expect(
      submitCheckoutTransaction({
        productId: 'p1',
        quantity: 1,
        customer: { fullName: 'J', email: 'j@e.com', phone: '3001234567' },
        delivery: { address: 'C1', city: 'Bog' },
        card: {
          number: '4242',
          cvc: '123',
          expMonth: '12',
          expYear: '29',
          cardHolder: 'J',
          installments: 1,
        },
      }),
    ).rejects.toThrow('Payment could not be processed');
  });
});
