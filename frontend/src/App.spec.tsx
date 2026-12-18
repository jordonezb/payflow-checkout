import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { CHECKOUT_STORAGE_KEY } from '@app/storage';
import { createAppStore } from '@app/store';
import { App } from './App';

const mockProducts = [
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
    description: 'Unavailable.',
    priceInCents: 12900000,
    currency: 'COP',
    stock: 0,
    imageUrl: '/images/mouse.svg',
  },
];

describe('Flujo completo de 5 pasos SPA (PayFlow Store)', () => {
  jest.setTimeout(15000);

  beforeEach(() => {
    window.localStorage.clear();
    jest.restoreAllMocks();
  });

  it('debería completar el flujo en 2 pasos API hasta APPROVED y recargar stock al volver', async () => {
    const user = userEvent.setup();
    const pendingTx = {
      id: 'tx-flow-1',
      reference: 'PF-1000',
      productId: mockProducts[0].id,
      customerId: 'cust-1',
      quantity: 2,
      amountInCents: 37800000,
      baseFeeInCents: 350000,
      deliveryFeeInCents: 1200000,
      totalInCents: 39350000,
      currency: 'COP',
      status: 'PENDING',
      customer: {
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        phone: '3001234567',
      },
    };

    const fetchMock = jest
      .fn()
      // 1. GET /products inicial
      .mockResolvedValueOnce({ ok: true, json: async () => ({ products: mockProducts }) })
      // 2. POST /transactions al confirmar Modal
      .mockResolvedValueOnce({ ok: true, json: async () => pendingTx })
      // 3. POST /transactions/:id/pay al pulsar "Pay"
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ...pendingTx,
          status: 'APPROVED',
          cardBrand: 'VISA',
          cardLastFour: '4242',
        }),
      })
      // 4. GET /products al pulsar "Back to Store"
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          products: [{ ...mockProducts[0], stock: 2 }, mockProducts[1]],
        }),
      });

    global.fetch = fetchMock as unknown as typeof fetch;

    const store = createAppStore();
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    // Paso 1: Product Page
    expect(await screen.findByText('Studio ANC Wireless Headphones')).toBeInTheDocument();
    expect(screen.getByText('Out of stock')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Increase quantity for Studio ANC Wireless Headphones/i }),
    );
    expect(screen.getByTestId(`qty-${mockProducts[0].id}`)).toHaveTextContent('2');

    const payButtons = screen.getAllByRole('button', { name: /Pay with credit card/i });
    expect(payButtons[1]).toBeDisabled();
    await user.click(payButtons[0]);

    // Paso 2: Modal con validación en vivo
    expect(screen.getByText('Card & Delivery Details')).toBeInTheDocument();
    const continueBtn = screen.getByRole('button', { name: /Continue to Summary/i });
    expect(continueBtn).toBeDisabled();

    const cardInput = screen.getByPlaceholderText('4242 4242 4242 4242');
    await user.type(cardInput, '4242424242424241');
    await user.tab();
    expect(screen.getByText(/Luhn check failed/i)).toBeInTheDocument();

    await user.clear(cardInput);
    await user.type(cardInput, '4242424242424242');
    await user.type(screen.getByPlaceholderText('12/29'), '1229');
    await user.type(screen.getByPlaceholderText('123'), '321');
    const holderInput = screen.getByPlaceholderText('JANE DOE');
    await user.type(holderInput, 'JANE');
    expect(screen.getByText(/at least 5 characters/i)).toBeInTheDocument();
    expect(continueBtn).toBeDisabled();
    await user.clear(holderInput);
    await user.type(holderInput, 'Jane Doe');
    await user.selectOptions(screen.getByLabelText(/Installments/i), '3');
    await user.type(screen.getByPlaceholderText('Jane Doe'), 'Jane Doe');
    await user.type(screen.getByPlaceholderText('jane@example.com'), 'jane@example.com');
    await user.type(screen.getByPlaceholderText('3001234567'), '3001234567');
    await user.type(screen.getByPlaceholderText('Calle 100 # 15-20'), 'Calle 100 # 15-20');
    await user.type(screen.getByPlaceholderText('Bogota'), 'Bogota');
    await user.type(screen.getByPlaceholderText('110111'), '110111');
    await user.type(screen.getByPlaceholderText(/Leave with concierge/i), 'Apt 402');

    await waitFor(() => expect(continueBtn).toBeEnabled());
    await user.click(continueBtn);

    // Paso 3: Summary Material Backdrop
    expect(await screen.findByText('Summary')).toBeInTheDocument();
    expect(screen.getByText(/Order Reference: PF-1000/i)).toBeInTheDocument();
    expect(screen.getByText('Product amount')).toBeInTheDocument();
    expect(screen.getByText('Base fee')).toBeInTheDocument();
    expect(screen.getByText('Delivery fee')).toBeInTheDocument();

    // Verifica que PAN ni CVC se persisten en localStorage
    const persisted = window.localStorage.getItem(CHECKOUT_STORAGE_KEY) ?? '';
    expect(persisted).not.toContain('4242424242424242');
    expect(persisted).not.toContain('321');

    await user.click(screen.getByTestId('confirm-pay-button'));

    // Paso 4: Final Status APPROVED
    expect(await screen.findByText('APPROVED')).toBeInTheDocument();
    expect(screen.getByText('tx-flow-1')).toBeInTheDocument();

    // Paso 5: Return to Store
    await user.click(screen.getByRole('button', { name: /Back to Store/i }));
    await waitFor(() => {
      expect(screen.getByText('2 in stock')).toBeInTheDocument();
    });
  });

  it('debería restaurar Summary tras F5, sincronizar con GET /transactions/:id y permitir reingresar tarjeta', async () => {
    const user = userEvent.setup();
    const pendingTx = {
      id: 'tx-f5-1',
      reference: 'PF-F5',
      productId: mockProducts[0].id,
      customerId: 'cust-1',
      quantity: 1,
      amountInCents: 18900000,
      baseFeeInCents: 350000,
      deliveryFeeInCents: 1200000,
      totalInCents: 20450000,
      currency: 'COP',
      status: 'PENDING',
      customer: {
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        phone: '3001234567',
      },
    };

    window.localStorage.setItem(
      CHECKOUT_STORAGE_KEY,
      JSON.stringify({
        step: 3,
        selectedProduct: mockProducts[0],
        quantity: 1,
        customer: pendingTx.customer,
        delivery: { address: 'Calle 100', city: 'Bogota', postalCode: '110111', notes: '' },
        cardMeta: {
          brand: 'MASTERCARD',
          lastFour: '4444',
          cardHolder: 'JANE DOE',
          expMonth: '12',
          expYear: '29',
          installments: 1,
        },
        transaction: pendingTx,
      }),
    );

    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ products: mockProducts }) })
      .mockResolvedValueOnce({ ok: true, json: async () => pendingTx }) as unknown as typeof fetch;

    const store = createAppStore();
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    expect(await screen.findByText('Summary')).toBeInTheDocument();
    expect(screen.getByText(/Session restored after reload/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Re-enter card number/i }));
    expect(screen.getByText('Card & Delivery Details')).toBeInTheDocument();
  });

  it('debería mostrar botón Retry si falla la carga inicial del catálogo', async () => {
    const user = userEvent.setup();
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ products: mockProducts }) }) as unknown as typeof fetch;

    const store = createAppStore();
    render(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    const retryBtn = await screen.findByRole('button', { name: /Retry/i });
    await user.click(retryBtn);
    expect(await screen.findByText('Studio ANC Wireless Headphones')).toBeInTheDocument();
  });
});
