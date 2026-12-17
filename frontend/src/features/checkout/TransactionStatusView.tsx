import { ArrowLeft } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@app/hooks';
import { Status } from '@components/Status';
import { resetCheckout } from '@features/checkout/checkoutSlice';
import { loadProducts } from '@features/products/productsSlice';
import { maskCardNumber } from '@utils/card.utils';
import { formatCopFromCents } from '@utils/currency.utils';

interface TransactionStatusViewProps {
  onClearEphemeralCard: () => void;
}

/**
 * Paso 4 y 5: Resultado final de transacción y retorno a Product Page con stock actualizado.
 */
export function TransactionStatusView({
  onClearEphemeralCard,
}: TransactionStatusViewProps): JSX.Element | null {
  const dispatch = useAppDispatch();
  const { step, transaction, delivery, cardMeta } = useAppSelector((state) => state.checkout);

  if (step !== 4 || !transaction) {
    return null;
  }

  const handleBackToStore = (): void => {
    onClearEphemeralCard();
    dispatch(resetCheckout());
    void dispatch(loadProducts());
  };

  const brandToShow = transaction.cardBrand ?? cardMeta.brand;
  const lastFourToShow = transaction.cardLastFour ?? cardMeta.lastFour;
  const deliverySummary = transaction.delivery
    ? `${transaction.delivery.address}, ${transaction.delivery.city}`
    : delivery.address
      ? `${delivery.address}, ${delivery.city}`
      : 'Registered address';

  return (
    <section className="status-screen" aria-label="Transaction status">
      <Status
        status={transaction.status}
        reference={transaction.reference}
        transactionId={transaction.id}
        message={transaction.statusMessage}
      />

      <div className="status-details-card">
        <div className="summary-line">
          <span>Card</span>
          <span>
            {brandToShow} · {maskCardNumber(lastFourToShow)}
          </span>
        </div>
        <div className="summary-line">
          <span>Delivery to</span>
          <span>{deliverySummary}</span>
        </div>
        <div className="summary-total">
          <span>Total charged</span>
          <strong>{formatCopFromCents(transaction.totalInCents, transaction.currency)}</strong>
        </div>
      </div>

      <button type="button" className="primary-button" onClick={handleBackToStore}>
        <ArrowLeft size={18} />
        <span>Back to Store</span>
      </button>
    </section>
  );
}
