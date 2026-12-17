import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  CardMetadataState,
  CheckoutStep,
  defaultPersistedCheckoutState,
  loadCheckoutState,
  PersistedCheckoutState,
} from '@app/storage';
import {
  ApiHttpError,
  createTransaction,
  CustomerData,
  DeliveryData,
  fetchTransactionById,
  payTransaction,
  ProcessPaymentPayload,
  Product,
  Transaction,
} from '@services/api';

export interface CheckoutState extends PersistedCheckoutState {
  isSubmitting: boolean;
  error: string | null;
}

export function createInitialCheckoutState(): CheckoutState {
  const persisted = loadCheckoutState();
  return {
    ...persisted,
    isSubmitting: false,
    error: null,
  };
}

export interface InitiateTransactionArgs {
  productId: string;
  quantity: number;
  customer: CustomerData;
  delivery: DeliveryData;
  cardMeta: CardMetadataState;
}

export const initiateCheckoutTransaction = createAsyncThunk<
  { transaction: Transaction; customer: CustomerData; delivery: DeliveryData; cardMeta: CardMetadataState },
  InitiateTransactionArgs,
  { state: { checkout: CheckoutState } }
>('checkout/initiateTransaction', async (args, { getState }) => {
  const currentTx = getState().checkout.transaction;
  const normalizedInputEmail = args.customer.email.trim().toLowerCase();
  const currentTxEmail = currentTx?.customer?.email?.trim().toLowerCase();

  // Evita crear transacciones duplicadas tras F5 si la transacción PENDING coincide
  if (
    currentTx &&
    currentTx.status === 'PENDING' &&
    currentTx.productId === args.productId &&
    currentTx.quantity === args.quantity &&
    currentTxEmail === normalizedInputEmail
  ) {
    return {
      transaction: currentTx,
      customer: args.customer,
      delivery: args.delivery,
      cardMeta: args.cardMeta,
    };
  }

  const transaction = await createTransaction({
    productId: args.productId,
    quantity: args.quantity,
    customer: args.customer,
  });

  return {
    transaction,
    customer: args.customer,
    delivery: args.delivery,
    cardMeta: args.cardMeta,
  };
});

export interface ConfirmPaymentArgs {
  transactionId: string;
  payload: ProcessPaymentPayload;
}

export const confirmPayment = createAsyncThunk<Transaction, ConfirmPaymentArgs>(
  'checkout/confirmPayment',
  async ({ transactionId, payload }) => {
    try {
      return await payTransaction(transactionId, payload);
    } catch (error) {
      // Ante cualquier error 5xx (502/503) de pasarela, sincroniza el estado ERROR real desde BD
      if (error instanceof ApiHttpError && error.statusCode >= 500) {
        try {
          return await fetchTransactionById(transactionId);
        } catch {
          throw error;
        }
      }
      throw error;
    }
  },
);

export const syncTransactionAfterReload = createAsyncThunk<Transaction, string>(
  'checkout/syncTransactionAfterReload',
  async (transactionId) => {
    return fetchTransactionById(transactionId);
  },
);

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: createInitialCheckoutState(),
  reducers: {
    startCheckoutForProduct(
      state,
      action: PayloadAction<{ product: Product; quantity: number }>,
    ) {
      state.selectedProduct = action.payload.product;
      state.quantity = action.payload.quantity;
      state.step = 2;
      state.error = null;
      state.transaction = null;
    },
    goToStep(state, action: PayloadAction<CheckoutStep>) {
      state.step = action.payload;
      state.error = null;
    },
    clearError(state) {
      state.error = null;
    },
    resetCheckout(state) {
      state.step = 1;
      state.selectedProduct = null;
      state.quantity = 1;
      state.customer = { ...defaultPersistedCheckoutState.customer };
      state.delivery = { ...defaultPersistedCheckoutState.delivery };
      state.cardMeta = { ...defaultPersistedCheckoutState.cardMeta };
      state.transaction = null;
      state.isSubmitting = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initiateCheckoutTransaction.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(initiateCheckoutTransaction.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.transaction = action.payload.transaction;
        state.customer = action.payload.customer;
        state.delivery = action.payload.delivery;
        state.cardMeta = action.payload.cardMeta;
        state.step = 3;
      })
      .addCase(initiateCheckoutTransaction.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.error.message || 'Unable to start checkout transaction';
      })
      .addCase(confirmPayment.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(confirmPayment.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.transaction = action.payload;
        state.step = 4;
      })
      .addCase(confirmPayment.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.error.message || 'Payment could not be processed';
      })
      .addCase(syncTransactionAfterReload.fulfilled, (state, action) => {
        state.transaction = action.payload;
        if (action.payload.status !== 'PENDING') {
          state.step = 4;
        }
      });
  },
});

export const { startCheckoutForProduct, goToStep, clearError, resetCheckout } =
  checkoutSlice.actions;

export const checkoutReducer = checkoutSlice.reducer;
