import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  CardMetadataState,
  CheckoutStep,
  defaultPersistedCheckoutState,
  loadCheckoutState,
  PersistedCheckoutState,
} from '../../app/storage';
import {
  CreateTransactionRequest,
  DeliveryPayload,
  submitCheckoutTransaction,
  TransactionResponse,
} from '../../services/api';

export interface CheckoutState extends PersistedCheckoutState {
  submitting: boolean;
  submitError: string | null;
}

export function createInitialCheckoutState(): CheckoutState {
  const persisted = loadCheckoutState();
  return {
    ...persisted,
    submitting: false,
    submitError: null,
  };
}

export const processCheckoutPayment = createAsyncThunk(
  'checkout/processPayment',
  async (payload: CreateTransactionRequest) => {
    return submitCheckoutTransaction(payload);
  },
);

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: createInitialCheckoutState(),
  reducers: {
    startCheckoutForProduct(
      state,
      action: PayloadAction<{ productId: string; quantity: number }>,
    ) {
      state.selectedProductId = action.payload.productId;
      state.quantity = action.payload.quantity;
      state.step = 2;
      state.submitError = null;
      state.transactionResult = null;
    },
    setQuantity(state, action: PayloadAction<number>) {
      state.quantity = Math.max(1, action.payload);
    },
    savePaymentAndDeliveryStep(
      state,
      action: PayloadAction<{ delivery: DeliveryPayload; cardMeta: CardMetadataState }>,
    ) {
      state.delivery = action.payload.delivery;
      state.cardMeta = action.payload.cardMeta;
      state.step = 3;
      state.submitError = null;
    },
    goToStep(state, action: PayloadAction<CheckoutStep>) {
      state.step = action.payload;
      state.submitError = null;
    },
    clearSubmitError(state) {
      state.submitError = null;
    },
    resetCheckout(state) {
      state.step = 1;
      state.selectedProductId = null;
      state.quantity = 1;
      state.delivery = { ...defaultPersistedCheckoutState.delivery };
      state.cardMeta = { ...defaultPersistedCheckoutState.cardMeta };
      state.transactionResult = null;
      state.submitting = false;
      state.submitError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(processCheckoutPayment.pending, (state) => {
        state.submitting = true;
        state.submitError = null;
      })
      .addCase(
        processCheckoutPayment.fulfilled,
        (state, action: PayloadAction<TransactionResponse>) => {
          state.submitting = false;
          state.transactionResult = action.payload;
          state.step = 4;
        },
      )
      .addCase(processCheckoutPayment.rejected, (state, action) => {
        state.submitting = false;
        state.submitError = action.error.message || 'Payment could not be processed';
      });
  },
});

export const {
  startCheckoutForProduct,
  setQuantity,
  savePaymentAndDeliveryStep,
  goToStep,
  clearSubmitError,
  resetCheckout,
} = checkoutSlice.actions;

export const checkoutReducer = checkoutSlice.reducer;
