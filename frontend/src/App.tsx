import { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@app/hooks';
import { syncTransactionAfterReload } from '@features/checkout/checkoutSlice';
import { CheckoutSummaryBackdrop } from '@features/checkout/CheckoutSummaryBackdrop';
import {
  EphemeralCardData,
  PaymentDeliveryModal,
} from '@features/checkout/PaymentDeliveryModal';
import { TransactionStatusView } from '@features/checkout/TransactionStatusView';
import { ProductPage } from '@features/products/ProductPage';
import { loadProducts } from '@features/products/productsSlice';

const emptyCard: EphemeralCardData = { number: '', cvc: '' };

/**
 * Componente raíz del SPA PayFlow Store con recuperación automática tras recarga (F5).
 */
export function App(): JSX.Element {
  const dispatch = useAppDispatch();
  const step = useAppSelector((state) => state.checkout.step);
  const transactionId = useAppSelector((state) => state.checkout.transaction?.id);
  const [ephemeralCard, setEphemeralCard] = useState<EphemeralCardData>(emptyCard);
  const initialReloadRef = useRef({ transactionId, step });

  useEffect(() => {
    void dispatch(loadProducts());
    const { transactionId: reloadedId, step: reloadedStep } = initialReloadRef.current;
    if (reloadedId && (reloadedStep === 3 || reloadedStep === 4)) {
      void dispatch(syncTransactionAfterReload(reloadedId));
    }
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
