import { AlertCircle, CreditCard, Loader2, MapPin, Shield } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@app/hooks';
import { Backdrop } from '@components/Backdrop';
import { CardLogos } from '@components/CardLogos';
import { confirmPayment, goToStep } from '@features/checkout/checkoutSlice';
import { EphemeralCardData } from '@features/checkout/PaymentDeliveryModal';
import { maskCardNumber } from '@utils/card.utils';
import { formatCopFromCents } from '@utils/currency.utils';

interface CheckoutSummaryBackdropProps {
  ephemeralCard: EphemeralCardData;
  onClearEphemeralCard: () => void;
}

/**
 * Paso 3: Summary en componente Material Backdrop con desglose y botón "Pay".
 */
export function CheckoutSummaryBackdrop({
  ephemeralCard,
  onClearEphemeralCard,
}: CheckoutSummaryBackdropProps): JSX.Element {
  const dispatch = useAppDispatch();
  const { step, selectedProduct, quantity, customer, delivery, cardMeta, transaction, isSubmitting, error } =
    useAppSelector((state) => state.checkout);

  const hasCardInMemory = ephemeralCard.number.length >= 13 && ephemeralCard.cvc.length >= 3;

  const handleConfirmPay = async (): Promise<void> => {
    if (!transaction || !hasCardInMemory || isSubmitting) {
      return;
    }

    const resultAction = await dispatch(
      confirmPayment({
        transactionId: transaction.id,
        payload: {
          card: {
            number: ephemeralCard.number,
            cvc: ephemeralCard.cvc,
            expMonth: cardMeta.expMonth,
            expYear: cardMeta.expYear,
            cardHolder: cardMeta.cardHolder,
            installments: cardMeta.installments,
          },
          delivery: {
            address: delivery.address,
            city: delivery.city,
            postalCode: delivery.postalCode || undefined,
            notes: delivery.notes || undefined,
          },
        },
      }),
    );

    if (confirmPayment.fulfilled.match(resultAction)) {
      onClearEphemeralCard();
    }
  };

  const backLayer =
    selectedProduct && transaction ? (
      <div className="backdrop-order-context">
        <div>
          <span className="back-layer-eyebrow">Order Reference: {transaction.reference}</span>
          <h3 className="back-layer-title">{selectedProduct.name}</h3>
          <p className="back-layer-meta">
            Qty: {quantity} · {customer.fullName}
          </p>
        </div>
        <strong className="back-layer-total">
          {formatCopFromCents(transaction.totalInCents, transaction.currency)}
        </strong>
      </div>
    ) : null;

  return (
    <Backdrop
      isOpen={step === 3}
      title="Summary"
      backLayer={backLayer}
      onClose={() => dispatch(goToStep(2))}
    >
      {selectedProduct && transaction ? (
        <div className="summary-body">
          <div className="summary-block">
            <div className="summary-line">
              <span>Product amount</span>
              <span>{formatCopFromCents(transaction.amountInCents, transaction.currency)}</span>
            </div>
            <div className="summary-line">
              <span>Base fee</span>
              <span>{formatCopFromCents(transaction.baseFeeInCents, transaction.currency)}</span>
            </div>
            <div className="summary-line">
              <span>Delivery fee</span>
              <span>{formatCopFromCents(transaction.deliveryFeeInCents, transaction.currency)}</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <strong>{formatCopFromCents(transaction.totalInCents, transaction.currency)}</strong>
            </div>
          </div>

          <div className="summary-block summary-info-grid">
            <div className="summary-info-item">
              <CreditCard size={16} />
              <div className="summary-card-meta">
                <div className="summary-card-row">
                  <span className="info-label">Payment method</span>
                  <CardLogos detectedBrand={cardMeta.brand} />
                </div>
                <p className="info-text">
                  {maskCardNumber(cardMeta.lastFour)} ({cardMeta.installments}x)
                </p>
              </div>
            </div>
            <div className="summary-info-item">
              <MapPin size={16} />
              <div>
                <span className="info-label">Delivery address</span>
                <p className="info-text">
                  {customer.fullName} — {delivery.address}, {delivery.city}
                </p>
              </div>
            </div>
          </div>

          {!hasCardInMemory ? (
            <div className="warning-banner" role="alert">
              <AlertCircle size={18} />
              <div>
                <p>
                  Session restored after reload. For your security, card number and CVC are never
                  saved in browser storage.
                </p>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => dispatch(goToStep(2))}
                >
                  Re-enter card number &amp; CVC
                </button>
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              disabled={isSubmitting}
              onClick={() => dispatch(goToStep(2))}
            >
              Edit details
            </button>
            <button
              type="button"
              className="primary-button"
              data-testid="confirm-pay-button"
              disabled={isSubmitting || !hasCardInMemory}
              onClick={() => void handleConfirmPay()}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Shield size={18} />
                  <span>Pay</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="state-box">
          <p>Order summary is not available.</p>
          <button
            type="button"
            className="secondary-button"
            onClick={() => dispatch(goToStep(1))}
          >
            Back to Store
          </button>
        </div>
      )}
    </Backdrop>
  );
}
