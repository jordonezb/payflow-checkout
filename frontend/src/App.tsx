import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from './app/hooks';
import { CheckoutSummaryBackdrop } from './features/checkout/CheckoutSummaryBackdrop';
import {
  EphemeralCardData,
  PaymentDeliveryModal,
} from './features/checkout/PaymentDeliveryModal';
import { TransactionStatusView } from './features/checkout/TransactionStatusView';
import { ProductPage } from './features/products/ProductPage';
import { loadProducts } from './features/products/productsSlice';

const emptyCard: EphemeralCardData = { number: '', cvc: '' };

/**
 * Raíz de la aplicación PayFlow Store. Orquesta el flujo de checkout de 5 pasos.
 */
export function App(): JSX.Element {
  const dispatch = useAppDispatch();
  const step = useAppSelector((state) => state.checkout.step);
  // Estado estrictamente en memoria volátil para PAN completo y CVV (nunca en localStorage)
  const [ephemeralCard, setEphemeralCard] = useState<EphemeralCardData>(emptyCard);

  useEffect(() => {
    void dispatch(loadProducts());
  }, [dispatch]);

  return (
    <div className="app-shell">
      <main className="app-main">
        {step === 4 ? (
          <TransactionStatusView onClearEphemeralCard={() => setEphemeralCard(emptyCard)} />
        ) : (
          <ProductPage />
        )}
      </main>

      <PaymentDeliveryModal
        ephemeralCard={ephemeralCard}
        onUpdateEphemeralCard={setEphemeralCard}
      />

      <CheckoutSummaryBackdrop
        ephemeralCard={ephemeralCard}
        onClearEphemeralCard={() => setEphemeralCard(emptyCard)}
      />
    </div>
  );
}
