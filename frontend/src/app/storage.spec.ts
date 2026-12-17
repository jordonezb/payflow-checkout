import {
  CHECKOUT_STORAGE_KEY,
  clearCheckoutState,
  defaultPersistedCheckoutState,
  loadCheckoutState,
  saveCheckoutState,
} from './storage';

describe('Persistencia localStorage resiliente (F5) y seguridad', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('debería guardar y recuperar el progreso sin almacenar jamás PAN ni CVV', () => {
    const stateWithExtra = {
      ...defaultPersistedCheckoutState,
      step: 3 as const,
      selectedProductId: 'prod-1',
      quantity: 2,
      delivery: {
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        phone: '3001234567',
        address: 'Calle 100',
        city: 'Bogota',
        postalCode: '110111',
        notes: 'Apt 402',
      },
      cardMeta: {
        cardHolder: 'JANE DOE',
        expMonth: '12',
        expYear: '29',
        installments: 1,
        brand: 'VISA' as const,
        lastFour: '4242',
      },
      cardNumber: '4242424242424242',
      cvv: '999',
    };

    saveCheckoutState(stateWithExtra);
    const rawStored = window.localStorage.getItem(CHECKOUT_STORAGE_KEY) ?? '';

    expect(rawStored).not.toContain('4242424242424242');
    expect(rawStored).not.toContain('999');

    const loaded = loadCheckoutState();
    expect(loaded.step).toBe(3);
    expect(loaded.selectedProductId).toBe('prod-1');
    expect(loaded.cardMeta.lastFour).toBe('4242');
    expect(loaded.delivery.city).toBe('Bogota');
  });

  it('debería manejar JSON corrupto en localStorage y limpiar el estado', () => {
    window.localStorage.setItem(CHECKOUT_STORAGE_KEY, '{invalid-json');
    expect(loadCheckoutState()).toEqual(defaultPersistedCheckoutState);

    clearCheckoutState();
    expect(window.localStorage.getItem(CHECKOUT_STORAGE_KEY)).toBeNull();
  });
});
