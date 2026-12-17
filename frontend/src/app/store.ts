import { configureStore } from '@reduxjs/toolkit';
import { clearCheckoutState, saveCheckoutState } from '@app/storage';
import { checkoutReducer, createInitialCheckoutState } from '@features/checkout/checkoutSlice';
import { productsReducer } from '@features/products/productsSlice';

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

  // Persiste automáticamente el progreso en localStorage (sin PAN ni CVC)
  store.subscribe(() => {
    const { checkout } = store.getState();
    if (checkout.step === 1 && !checkout.selectedProduct && !checkout.transaction) {
      clearCheckoutState();
      return;
    }

    saveCheckoutState({
      step: checkout.step,
      selectedProduct: checkout.selectedProduct,
      quantity: checkout.quantity,
      customer: checkout.customer,
      delivery: checkout.delivery,
      cardMeta: checkout.cardMeta,
      transaction: checkout.transaction,
    });
  });

  return store;
}

export const store = createAppStore();

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
