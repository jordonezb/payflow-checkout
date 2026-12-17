import {
  ApiHttpError,
  createTransaction,
  fetchProductById,
  fetchProducts,
  fetchTransactionById,
  payTransaction,
} from '@services/api';

describe('Cliente HTTP API (5 endpoints)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('debería consumir los 5 endpoints correctamente', async () => {
    const product = {
      id: 'p1',
      name: 'Headphones',
      description: 'ANC',
      priceInCents: 18900000,
      currency: 'COP',
      stock: 5,
      imageUrl: '/images/headphones.svg',
    };
    const tx = {
      id: 'tx-1',
      reference: 'PF-1',
      productId: 'p1',
      customerId: 'c1',
      quantity: 1,
      amountInCents: 18900000,
      baseFeeInCents: 350000,
      deliveryFeeInCents: 1200000,
      totalInCents: 20450000,
      currency: 'COP',
      status: 'PENDING' as const,
    };

    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ products: [product] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => product })
      .mockResolvedValueOnce({ ok: true, json: async () => tx })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ...tx, status: 'APPROVED' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => tx }) as unknown as typeof fetch;

    expect(await fetchProducts()).toEqual([product]);
    expect(await fetchProductById('p1')).toEqual(product);
    expect(
      (
        await createTransaction({
          productId: 'p1',
          quantity: 1,
          customer: { fullName: 'Jane', email: 'jane@example.com', phone: '3001234567' },
        })
      ).status,
    ).toBe('PENDING');
    expect(
      (
        await payTransaction('tx-1', {
          card: {
            number: '4242424242424242',
            cvc: '123',
            expMonth: '12',
            expYear: '29',
            cardHolder: 'JANE DOE',
            installments: 1,
          },
          delivery: { address: 'Calle 1', city: 'Bogota' },
        })
      ).status,
    ).toBe('APPROVED');
    expect((await fetchTransactionById('tx-1')).id).toBe('tx-1');
  });

  it('debería lanzar ApiHttpError tipado con statusCode y mensajes legibles', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) })
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ message: 'Product not found' }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ message: ['Invalid email', 'Invalid phone'] }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 502,
        json: async () => ({ message: 'Gateway down', code: 'PAYMENT_FAILED' }),
      })
      .mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({}) }) as unknown as typeof fetch;

    await expect(fetchProducts()).rejects.toMatchObject({ statusCode: 500 });
    await expect(fetchProductById('missing')).rejects.toThrow('Product not found');
    await expect(
      createTransaction({
        productId: 'p1',
        quantity: 1,
        customer: { fullName: 'J', email: 'bad', phone: '1' },
      }),
    ).rejects.toThrow('Invalid email, Invalid phone');

    try {
      await payTransaction('tx-1', {
        card: {
          number: '4242',
          cvc: '123',
          expMonth: '12',
          expYear: '29',
          cardHolder: 'J',
          installments: 1,
        },
        delivery: { address: 'C1', city: 'Bog' },
      });
    } catch (err) {
      expect(err).toBeInstanceOf(ApiHttpError);
      expect((err as ApiHttpError).statusCode).toBe(502);
    }

    await expect(fetchTransactionById('tx-missing')).rejects.toThrow(
      'Unable to retrieve transaction status',
    );
  });
});
