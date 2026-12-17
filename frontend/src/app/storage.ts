import { CustomerData, DeliveryData, Product, Transaction } from '@services/api';
import { CardBrand } from '@utils/card.utils';

export const CHECKOUT_STORAGE_KEY = 'payflow_checkout_state_v2';

export type CheckoutStep = 1 | 2 | 3 | 4;

export interface CardMetadataState {
  brand: CardBrand;
  lastFour: string;
  cardHolder: string;
  expMonth: string;
  expYear: string;
  installments: number;
}

export interface PersistedCheckoutState {
  step: CheckoutStep;
  selectedProduct: Product | null;
  quantity: number;
  customer: CustomerData;
  delivery: DeliveryData;
  cardMeta: CardMetadataState;
  transaction: Transaction | null;
}

export const defaultPersistedCheckoutState: PersistedCheckoutState = {
  step: 1,
  selectedProduct: null,
  quantity: 1,
  customer: {
    fullName: '',
    email: '',
    phone: '',
  },
  delivery: {
    address: '',
    city: '',
    postalCode: '',
    notes: '',
  },
  cardMeta: {
    brand: 'UNKNOWN',
    lastFour: '',
    cardHolder: '',
    expMonth: '',
    expYear: '',
    installments: 1,
  },
  transaction: null,
};

/**
 * Carga el progreso del checkout desde localStorage para recuperación ante recarga (F5).
 */
export function loadCheckoutState(): PersistedCheckoutState {
  try {
    const raw = window.localStorage.getItem(CHECKOUT_STORAGE_KEY);
    if (!raw) {
      return defaultPersistedCheckoutState;
    }

    const parsed = JSON.parse(raw) as Partial<PersistedCheckoutState>;
    const validStep: CheckoutStep =
      parsed.step === 1 || parsed.step === 2 || parsed.step === 3 || parsed.step === 4
        ? parsed.step
        : 1;

    return {
      step: validStep,
      selectedProduct: parsed.selectedProduct ?? null,
      quantity:
        typeof parsed.quantity === 'number' && parsed.quantity > 0 ? parsed.quantity : 1,
      customer: {
        ...defaultPersistedCheckoutState.customer,
        ...(parsed.customer ?? {}),
      },
      delivery: {
        ...defaultPersistedCheckoutState.delivery,
        ...(parsed.delivery ?? {}),
      },
      cardMeta: {
        ...defaultPersistedCheckoutState.cardMeta,
        ...(parsed.cardMeta ?? {}),
      },
      transaction: parsed.transaction ?? null,
    };
  } catch {
    return defaultPersistedCheckoutState;
  }
}

/**
 * Persiste el estado seguro del checkout sin guardar jamás PAN completo ni CVC.
 */
export function saveCheckoutState(state: PersistedCheckoutState): void {
  try {
    const sanitized: PersistedCheckoutState = {
      step: state.step,
      selectedProduct: state.selectedProduct,
      quantity: state.quantity,
      customer: {
        fullName: state.customer.fullName,
        email: state.customer.email,
        phone: state.customer.phone,
      },
      delivery: {
        address: state.delivery.address,
        city: state.delivery.city,
        postalCode: state.delivery.postalCode ?? '',
        notes: state.delivery.notes ?? '',
      },
      cardMeta: {
        brand: state.cardMeta.brand,
        lastFour: state.cardMeta.lastFour,
        cardHolder: state.cardMeta.cardHolder,
        expMonth: state.cardMeta.expMonth,
        expYear: state.cardMeta.expYear,
        installments: state.cardMeta.installments,
      },
      transaction: state.transaction,
    };

    window.localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignorar errores de cuota o modo privado en navegador
  }
}

export function clearCheckoutState(): void {
  try {
    window.localStorage.removeItem(CHECKOUT_STORAGE_KEY);
  } catch {
    // Ignorar errores de acceso a localStorage
  }
}
