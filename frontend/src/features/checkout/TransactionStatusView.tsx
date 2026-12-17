import { ArrowLeft } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { Status } from '../../components/Status';
import { formatCurrencyFromCents, maskCardLastFour } from '../../utils/formatters';
import { loadProducts } from '../products/productsSlice';
import { resetCheckout } from './checkoutSlice';

interface TransactionStatusViewProps {
  onClearEphemeralCard: () => void;
}

/**
 * Paso 4 y 5: Pantalla de resultado final (APPROVED / DECLINED / ERROR) y retorno al catálogo.
 */
export function TransactionStatusView({
  onClearEphemeralCard,
}: TransactionStatusViewProps): JSX.Element | null {
  const dispatch = useAppDispatch();
  const { step, transactionResult, delivery } = useAppSelector((state) => state.checkout);

  if (step !== 4 || !transactionResult) {
    return null;
  }

  const handleBackToStore = (): void => {
    onClearEphemeralCard();
    dispatch(resetCheckout());
    void dispatch(loadProducts());
  };

  return (
    <section className="status-screen" aria-label="Transaction status">
      <Status
        status={transactionResult.status}
        reference={transactionResult.reference}
        transactionId={transactionResult.id}
        message={transactionResult.statusMessage}
      />

      <div className="status-details-card">
        <div className="summary-line">
          <span>Card</span>
          <span>
            {transactionResult.cardBrand} • {maskCardLastFour(transactionResult.cardLastFour)}
          </span>
        </div>
        <div className="summary-line">
          <span>Delivery to</span>
          <span>
            {delivery.address ? `${delivery.address}, ${delivery.city}` : 'Registered address'}
          </span>
        </div>
        <div className="summary-total">
          <span>Total charged</span>
          <strong>
            {formatCurrencyFromCents(transactionResult.totalInCents, transactionResult.currency)}
          </strong>
        </div>
      </div>

      <button type="button" className="primary-button" onClick={handleBackToStore}>
        <ArrowLeft size={18} />
        <span>Back to store</span>
      </button>
    </section>
  );
}
