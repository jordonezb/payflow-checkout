import { AlertCircle, CreditCard, Loader2, MapPin, Shield } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { Backdrop } from '../../components/Backdrop';
import { formatCurrencyFromCents, maskCardLastFour } from '../../utils/formatters';
import { goToStep, processCheckoutPayment } from './checkoutSlice';
import { EphemeralCardData } from './PaymentDeliveryModal';

interface CheckoutSummaryBackdropProps {
  ephemeralCard: EphemeralCardData;
  onClearEphemeralCard: () => void;
}

/**
 * Paso 3: Summary en componente Backdrop con desglose de tarifas y botón "Pay".
 */
export function CheckoutSummaryBackdrop({
  ephemeralCard,
  onClearEphemeralCard,
}: CheckoutSummaryBackdropProps): JSX.Element {
  const dispatch = useAppDispatch();
  const { step, selectedProductId, quantity, delivery, cardMeta, submitting, submitError } =
    useAppSelector((state) => state.checkout);
  const { items, fees } = useAppSelector((state) => state.products);

  const selectedProduct = items.find((item) => item.id === selectedProductId);
  const hasCardInMemory = ephemeralCard.number.length >= 13 && ephemeralCard.cvc.length >= 3;

  const productSubtotal = selectedProduct ? selectedProduct.priceInCents * quantity : 0;
  const totalInCents = productSubtotal + fees.baseFeeInCents + fees.deliveryFeeInCents;

  const handleConfirmPay = async (): Promise<void> => {
    if (!selectedProduct || !hasCardInMemory || submitting) {
      return;
    }

    const resultAction = await dispatch(
      processCheckoutPayment({
        productId: selectedProduct.id,
        quantity,
        customer: {
          fullName: delivery.fullName,
          email: delivery.email,
          phone: delivery.phone,
        },
        delivery: {
          address: delivery.address,
          city: delivery.city,
          postalCode: delivery.postalCode,
          notes: delivery.notes,
        },
        card: {
          number: ephemeralCard.number,
          cvc: ephemeralCard.cvc,
          expMonth: cardMeta.expMonth,
          expYear: cardMeta.expYear,
          cardHolder: cardMeta.cardHolder,
          installments: cardMeta.installments,
        },
      }),
    );

    if (processCheckoutPayment.fulfilled.match(resultAction)) {
      onClearEphemeralCard();
    }
  };

  return (
    <Backdrop
      isOpen={step === 3}
      title="Summary"
      onClose={() => dispatch(goToStep(2))}
    >
      {selectedProduct ? (
        <div className="summary-body">
          <div className="summary-block">
            <div className="summary-product-row">
              <div>
                <h3 className="summary-product-name">{selectedProduct.name}</h3>
                <p className="summary-meta">Quantity: {quantity}</p>
              </div>
              <strong className="summary-amount">
                {formatCurrencyFromCents(productSubtotal, fees.currency)}
              </strong>
            </div>
          </div>

          <div className="summary-block">
            <div className="summary-line">
              <span>Product subtotal</span>
              <span>{formatCurrencyFromCents(productSubtotal, fees.currency)}</span>
            </div>
            <div className="summary-line">
              <span>Base Fee</span>
              <span>{formatCurrencyFromCents(fees.baseFeeInCents, fees.currency)}</span>
            </div>
            <div className="summary-line">
              <span>Delivery Fee</span>
              <span>{formatCurrencyFromCents(fees.deliveryFeeInCents, fees.currency)}</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <strong>{formatCurrencyFromCents(totalInCents, fees.currency)}</strong>
            </div>
          </div>

          <div className="summary-block summary-info-grid">
            <div className="summary-info-item">
              <CreditCard size={16} />
              <div>
                <span className="info-label">Payment method</span>
                <p className="info-text">
                  {cardMeta.brand} • {maskCardLastFour(cardMeta.lastFour)} ({cardMeta.installments}x)
                </p>
              </div>
            </div>
            <div className="summary-info-item">
              <MapPin size={16} />
              <div>
                <span className="info-label">Delivery address</span>
                <p className="info-text">
                  {delivery.fullName} — {delivery.address}, {delivery.city}
                </p>
              </div>
            </div>
          </div>

          {!hasCardInMemory ? (
            <div className="warning-banner" role="alert">
              <AlertCircle size={18} />
              <div>
                <p>
                  Session restored after reload. For your security, card number and CVV are never
                  saved in browser storage.
                </p>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => dispatch(goToStep(2))}
                >
                  Re-enter card number &amp; CVV
                </button>
              </div>
            </div>
          ) : null}

          {submitError ? (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              <span>{submitError}</span>
            </div>
          ) : null}

          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              disabled={submitting}
              onClick={() => dispatch(goToStep(2))}
            >
              Edit details
            </button>
            <button
              type="button"
              className="primary-button"
              data-testid="confirm-pay-button"
              disabled={submitting || !hasCardInMemory}
              onClick={() => void handleConfirmPay()}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Shield size={18} />
                  <span>Pay {formatCurrencyFromCents(totalInCents, fees.currency)}</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="state-box">
          <p>Loading product summary...</p>
          <button
            type="button"
            className="secondary-button"
            onClick={() => dispatch(goToStep(1))}
          >
            Back to store
          </button>
        </div>
      )}
    </Backdrop>
  );
}
