import { DeliveryPayload, TransactionResponse } from '../services/api';
import { CardBrand } from '../utils/cardBrand';

export const CHECKOUT_STORAGE_KEY = 'payflow_checkout_state_v1';

export type CheckoutStep = 1 | 2 | 3 | 4;

export interface CardMetadataState {
  cardHolder: string;
  expMonth: string;
  expYear: string;
  installments: number;
  brand: CardBrand;
  lastFour: string;
}

export interface PersistedCheckoutState {
  step: CheckoutStep;
  selectedProductId: string | null;
  quantity: number;
  delivery: DeliveryPayload;
  cardMeta: CardMetadataState;
  transactionResult: TransactionResponse | null;
}

export const defaultPersistedCheckoutState: PersistedCheckoutState = {
  step: 1,
  selectedProductId: null,
  quantity: 1,
  delivery: {
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    notes: '',
  },
  cardMeta: {
    cardHolder: '',
    expMonth: '',
    expYear: '',
    installments: 1,
    brand: 'UNKNOWN',
    lastFour: '',
  },
  transactionResult: null,
};

/**
 * Carga el progreso del checkout desde localStorage garantizando resiliencia ante F5.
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
      selectedProductId:
        typeof parsed.selectedProductId === 'string' ? parsed.selectedProductId : null,
      quantity:
        typeof parsed.quantity === 'number' && parsed.quantity > 0 ? parsed.quantity : 1,
      delivery: {
        ...defaultPersistedCheckoutState.delivery,
        ...(parsed.delivery ?? {}),
      },
      cardMeta: {
        ...defaultPersistedCheckoutState.cardMeta,
        ...(parsed.cardMeta ?? {}),
      },
      transactionResult: parsed.transactionResult ?? null,
    };
  } catch {
    return defaultPersistedCheckoutState;
  }
}

/**
 * Persiste el progreso del checkout sin almacenar nunca PAN completo ni CVV.
 */
export function saveCheckoutState(state: PersistedCheckoutState): void {
  try {
    const sanitized: PersistedCheckoutState = {
      step: state.step,
      selectedProductId: state.selectedProductId,
      quantity: state.quantity,
      delivery: {
        fullName: state.delivery.fullName,
        email: state.delivery.email,
        phone: state.delivery.phone,
        address: state.delivery.address,
        city: state.delivery.city,
        postalCode: state.delivery.postalCode ?? '',
        notes: state.delivery.notes ?? '',
      },
      cardMeta: {
        cardHolder: state.cardMeta.cardHolder,
        expMonth: state.cardMeta.expMonth,
        expYear: state.cardMeta.expYear,
        installments: state.cardMeta.installments,
        brand: state.cardMeta.brand,
        lastFour: state.cardMeta.lastFour,
      },
      transactionResult: state.transactionResult,
    };

    window.localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignorar errores de cuota o modo privado en localStorage
  }
}

export function clearCheckoutState(): void {
  try {
    window.localStorage.removeItem(CHECKOUT_STORAGE_KEY);
  } catch {
    // Ignorar errores de acceso a localStorage
  }
}
