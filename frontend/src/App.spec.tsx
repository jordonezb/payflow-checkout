import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { App } from './App';
import { createAppStore } from './app/store';
import { CHECKOUT_STORAGE_KEY } from './app/storage';

const mockCatalog = {
  products: [
    {
      id: '11111111-1111-4111-8111-111111111101',
      name: 'Studio ANC Wireless Headphones',
      description: 'Active noise cancelling headphones.',
      priceInCents: 18900000,
      currency: 'COP',
      stock: 4,
      imageUrl: '/images/headphones.svg',
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      name: 'Sold Out Gadget',
      description: 'Currently unavailable.',
      priceInCents: 9900000,
      currency: 'COP',
      stock: 0,
      imageUrl: '/images/mouse.svg',
    },
  ],
  fees: {
    baseFeeInCents: 350000,
    deliveryFeeInCents: 1200000,
    currency: 'COP',
  },
};

describe('Flujo completo de 5 pasos (PayFlow Store)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.restoreAllMocks();
  });

  it('debería validar formulario, ajustar cantidad, completar pago APPROVED y actualizar stock', async () => {
    const user = userEvent.setup();
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockCatalog,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'tx-approved-1',
          reference: 'PF-1000',
          productId: mockCatalog.products[0].id,
          quantity: 2,
          productAmountInCents: 37800000,
          baseFeeInCents: 350000,
          deliveryFeeInCents: 1200000,
          totalInCents: 39350000,
          currency: 'COP',
          status: 'APPROVED',
          cardBrand: 'VISA',
          cardLastFour: '4242',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ...mockCatalog,
          products: [{ ...mockCatalog.products[0], stock: 2 }, mockCatalog.products[1]],
        }),
      });

    global.fetch = fetchMock as unknown as typeof fetch;

    const store = createAppStore();
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    expect(await screen.findByText('Studio ANC Wireless Headphones')).toBeInTheDocument();
    expect(screen.getByText('4 in stock')).toBeInTheDocument();
    expect(screen.getByText('Out of stock')).toBeInTheDocument();

    // Aumentar y disminuir cantidad
    await user.click(
      screen.getByRole('button', { name: /Increase quantity for Studio ANC Wireless Headphones/i }),
    );
    expect(screen.getByTestId(`qty-${mockCatalog.products[0].id}`)).toHaveTextContent('2');

    const payButtons = screen.getAllByRole('button', { name: /Pay with credit card/i });
    expect(payButtons[1]).toBeDisabled();
    await user.click(payButtons[0]);

    // Paso 2: probar validación fallida antes de rellenar
    expect(screen.getByText('Card & Delivery Details')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continue to Summary/i }));
    expect(screen.getByText(/Luhn check failed/i)).toBeInTheDocument();

    // Rellenar tarjeta VISA válida y datos de delivery
    await user.type(screen.getByPlaceholderText('4242 4242 4242 4242'), '4242424242424242');
    await user.type(screen.getByPlaceholderText('12/29'), '1229');
    await user.type(screen.getByPlaceholderText('123'), '321');
    await user.type(screen.getByPlaceholderText('JANE DOE'), 'Jane Doe');
    await user.selectOptions(screen.getByLabelText(/Installments/i), '3');
    await user.type(screen.getByPlaceholderText('Jane Doe'), 'Jane Doe');
    await user.type(screen.getByPlaceholderText('jane@example.com'), 'jane@example.com');
    await user.type(screen.getByPlaceholderText('3001234567'), '3001234567');
    await user.type(screen.getByPlaceholderText('Calle 100 # 15-20'), 'Calle 100 # 15-20');
    await user.type(screen.getByPlaceholderText('Bogota'), 'Bogota');
    await user.type(screen.getByPlaceholderText('110111'), '110111');
    await user.type(screen.getByPlaceholderText(/Apartment/i), 'Apt 402');

    await user.click(screen.getByRole('button', { name: /Continue to Summary/i }));

    // Paso 3: Summary en Backdrop
    expect(screen.getByText('Summary')).toBeInTheDocument();
    expect(screen.getByText('Base Fee')).toBeInTheDocument();
    expect(screen.getByText('Delivery Fee')).toBeInTheDocument();

    const persisted = window.localStorage.getItem(CHECKOUT_STORAGE_KEY) ?? '';
    expect(persisted).not.toContain('4242424242424242');
    expect(persisted).not.toContain('321');

    // Probar botón "Edit details" y volver a Summary
    await user.click(screen.getByRole('button', { name: /Edit details/i }));
    expect(screen.getByText('Card & Delivery Details')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continue to Summary/i }));

    await user.click(screen.getByTestId('confirm-pay-button'));

    // Paso 4: Final Status APPROVED
    expect(await screen.findByText('APPROVED')).toBeInTheDocument();
    expect(screen.getByText('tx-approved-1')).toBeInTheDocument();

    // Paso 5: Retorno al catálogo
    await user.click(screen.getByRole('button', { name: /Back to store/i }));
    await waitFor(() => {
      expect(screen.getByText('2 in stock')).toBeInTheDocument();
    });
  });

  it('debería restaurar Summary tras F5 y solicitar reingreso seguro de tarjeta', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      CHECKOUT_STORAGE_KEY,
      JSON.stringify({
        step: 3,
        selectedProductId: mockCatalog.products[0].id,
        quantity: 1,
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
          installments: 1,
          brand: 'MASTERCARD',
          lastFour: '4444',
        },
        transactionResult: null,
      }),
    );

    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => mockCatalog,
    }) as unknown as typeof fetch;

    const store = createAppStore();
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    expect(await screen.findByText('Summary')).toBeInTheDocument();
    expect(await screen.findByText(/Session restored after reload/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Re-enter card number/i }));
    expect(screen.getByText('Card & Delivery Details')).toBeInTheDocument();
  });

  it('debería mostrar error al fallar el catálogo y permitir reintentar', async () => {
    const user = userEvent.setup();
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true, json: async () => mockCatalog }) as unknown as typeof fetch;

    const store = createAppStore();
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    expect(await screen.findByRole('button', { name: /Retry/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Retry/i }));
    expect(await screen.findByText('Studio ANC Wireless Headphones')).toBeInTheDocument();
  });
});
