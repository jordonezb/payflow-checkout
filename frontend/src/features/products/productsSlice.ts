import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { CheckoutFees, fetchProductsCatalog, ProductItem } from '../../services/api';

export interface ProductsState {
  items: ProductItem[];
  fees: CheckoutFees;
  loading: boolean;
  error: string | null;
}

const initialState: ProductsState = {
  items: [],
  fees: {
    baseFeeInCents: 350000,
    deliveryFeeInCents: 1200000,
    currency: 'COP',
  },
  loading: false,
  error: null,
};

export const loadProducts = createAsyncThunk('products/loadAll', async () => {
  return fetchProductsCatalog();
});

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.products;
        state.fees = action.payload.fees;
      })
      .addCase(loadProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Unable to load products';
      });
  },
});

export const productsReducer = productsSlice.reducer;
