import { configureStore } from '@reduxjs/toolkit';
import { checkoutReducer, createInitialCheckoutState } from '../features/checkout/checkoutSlice';
import { productsReducer } from '../features/products/productsSlice';
import { clearCheckoutState, saveCheckoutState } from './storage';

export function createAppStore() {
  const store = configureStore({
    reducer: {
      products: productsReducer,
      checkout: checkoutReducer,
    },
    preloadedState: {
      checkout: createInitialCheckoutState(),
    },
  });

  // Sincroniza automáticamente el progreso del checkout hacia localStorage (sin PAN ni CVV)
  store.subscribe(() => {
    const { checkout } = store.getState();
    if (checkout.step === 1 && !checkout.selectedProductId && !checkout.transactionResult) {
      clearCheckoutState();
      return;
    }

    saveCheckoutState({
      step: checkout.step,
      selectedProductId: checkout.selectedProductId,
      quantity: checkout.quantity,
      delivery: checkout.delivery,
      cardMeta: checkout.cardMeta,
      transactionResult: checkout.transactionResult,
    });
  });

  return store;
}

export const store = createAppStore();

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
