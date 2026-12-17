import {
  CHECKOUT_STORAGE_KEY,
  clearCheckoutState,
  defaultPersistedCheckoutState,
  loadCheckoutState,
  saveCheckoutState,
} from '@app/storage';

describe('Persistencia localStorage resiliente (F5) y seguridad', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('debería guardar y recuperar progreso sin almacenar jamás PAN ni CVC', () => {
    const stateWithSecrets = {
      ...defaultPersistedCheckoutState,
      step: 3 as const,
      selectedProduct: {
        id: 'prod-1',
        name: 'Headphones',
        description: 'ANC',
        priceInCents: 18900000,
        currency: 'COP',
        stock: 5,
        imageUrl: '/images/headphones.svg',
      },
      quantity: 2,
      customer: {
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        phone: '3001234567',
      },
      delivery: {
        address: 'Calle 100',
        city: 'Bogota',
        postalCode: '110111',
        notes: 'Apt 402',
      },
      cardMeta: {
        brand: 'VISA' as const,
        lastFour: '4242',
        cardHolder: 'JANE DOE',
        expMonth: '12',
        expYear: '29',
        installments: 1,
      },
      transaction: null,
      number: '4242424242424242',
      cvc: '999',
    };

    saveCheckoutState(stateWithSecrets);
    const raw = window.localStorage.getItem(CHECKOUT_STORAGE_KEY) ?? '';

    expect(raw).not.toContain('4242424242424242');
    expect(raw).not.toContain('999');

    const loaded = loadCheckoutState();
    expect(loaded.step).toBe(3);
    expect(loaded.selectedProduct?.id).toBe('prod-1');
    expect(loaded.customer.email).toBe('jane@example.com');
    expect(loaded.cardMeta.lastFour).toBe('4242');
  });

  it('debería manejar JSON corrupto o step inválido y limpiar localStorage', () => {
    window.localStorage.setItem(CHECKOUT_STORAGE_KEY, '{invalid-json');
    expect(loadCheckoutState()).toEqual(defaultPersistedCheckoutState);

    window.localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify({ step: 99 }));
    expect(loadCheckoutState().step).toBe(1);

    clearCheckoutState();
    expect(window.localStorage.getItem(CHECKOUT_STORAGE_KEY)).toBeNull();
  });
});
