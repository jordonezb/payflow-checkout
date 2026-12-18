import { AlertCircle, Loader2, Lock, Truck } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@app/hooks';
import { CardLogos } from '@components/CardLogos';
import { Modal } from '@components/Modal';
import { goToStep, initiateCheckoutTransaction } from '@features/checkout/checkoutSlice';
import {
  detectCardBrand,
  formatCardNumber,
  formatExpiryInput,
  isValidCvc,
  isValidExpiryDate,
  isValidLuhn,
  sanitizeDigits,
} from '@utils/card.utils';

export interface EphemeralCardData {
  number: string;
  cvc: string;
}

interface PaymentDeliveryModalProps {
  ephemeralCard: EphemeralCardData;
  onUpdateEphemeralCard: (card: EphemeralCardData) => void;
}

interface FormFieldErrors {
  cardNumber?: string;
  expiry?: string;
  cvc?: string;
  cardHolder?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
}

const INSTALLMENT_OPTIONS = [1, 2, 3, 6, 12, 24, 36];

/**
 * Paso 2: Modal de Payment Info (Luhn + logos VISA/MasterCard) y Customer & Delivery Info.
 */
export function PaymentDeliveryModal({
  ephemeralCard,
  onUpdateEphemeralCard,
}: PaymentDeliveryModalProps): JSX.Element {
  const dispatch = useAppDispatch();
  const { step, selectedProduct, quantity, customer, delivery, cardMeta, isSubmitting, error } =
    useAppSelector((state) => state.checkout);

  const [cardNumber, setCardNumber] = useState(formatCardNumber(ephemeralCard.number));
  const [cvc, setCvc] = useState(ephemeralCard.cvc);
  const [expiry, setExpiry] = useState(
    cardMeta.expMonth && cardMeta.expYear ? `${cardMeta.expMonth}/${cardMeta.expYear}` : '',
  );
  const [cardHolder, setCardHolder] = useState(cardMeta.cardHolder);
  const [installments, setInstallments] = useState(cardMeta.installments || 1);

  const [fullName, setFullName] = useState(customer.fullName);
  const [email, setEmail] = useState(customer.email);
  const [phone, setPhone] = useState(customer.phone);
  const [address, setAddress] = useState(delivery.address);
  const [city, setCity] = useState(delivery.city);
  const [postalCode, setPostalCode] = useState(delivery.postalCode ?? '');
  const [notes, setNotes] = useState(delivery.notes ?? '');

  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (step === 2) {
      setCardNumber(formatCardNumber(ephemeralCard.number));
      setCvc(ephemeralCard.cvc);
      if (cardMeta.expMonth && cardMeta.expYear) {
        setExpiry(`${cardMeta.expMonth}/${cardMeta.expYear}`);
      }
      setCardHolder(cardMeta.cardHolder);
      setInstallments(cardMeta.installments || 1);
      setFullName(customer.fullName);
      setEmail(customer.email);
      setPhone(customer.phone);
      setAddress(delivery.address);
      setCity(delivery.city);
      setPostalCode(delivery.postalCode ?? '');
      setNotes(delivery.notes ?? '');
      setTouched({});
    }
  }, [step, ephemeralCard.number, ephemeralCard.cvc, cardMeta, customer, delivery]);

  const computeErrors = (): FormFieldErrors => {
    const errors: FormFieldErrors = {};
    const cleanNumber = sanitizeDigits(cardNumber);
    const [expMonth = '', expYear = ''] = expiry.split('/');

    if (!isValidLuhn(cleanNumber)) {
      errors.cardNumber = 'Enter a valid credit card number (Luhn check failed)';
    }
    if (!isValidExpiryDate(expMonth, expYear)) {
      errors.expiry = 'Enter a valid future expiry date (MM/YY)';
    }
    if (!isValidCvc(cvc)) {
      errors.cvc = 'Enter a valid 3 or 4 digit CVC';
    }
    const trimmedHolder = cardHolder.trim();
    if (!trimmedHolder) {
      errors.cardHolder = 'Cardholder name is required';
    } else if (trimmedHolder.length < 5) {
      errors.cardHolder = 'Cardholder name must be at least 5 characters';
    }
    if (!fullName.trim()) {
      errors.fullName = 'Full name is required';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Valid email address is required';
    }
    if (!/^\+?\d{7,15}$/.test(phone.trim())) {
      errors.phone = 'Phone must contain 7 to 15 digits';
    }
    if (!address.trim()) {
      errors.address = 'Delivery address is required';
    }
    if (!city.trim()) {
      errors.city = 'City is required';
    }

    return errors;
  };

  const fieldErrors = computeErrors();
  const isFormValid = Object.keys(fieldErrors).length === 0;
  const detectedBrand = detectCardBrand(cardNumber);

  const markTouched = (field: string): void => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!isFormValid || !selectedProduct || isSubmitting) {
      return;
    }

    const cleanNumber = sanitizeDigits(cardNumber);
    const [expMonth = '', expYear = ''] = expiry.split('/');

    // PAN completo y CVC solo permanecen en memoria volátil
    onUpdateEphemeralCard({
      number: cleanNumber,
      cvc: sanitizeDigits(cvc),
    });

    await dispatch(
      initiateCheckoutTransaction({
        productId: selectedProduct.id,
        quantity,
        customer: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
        },
        delivery: {
          address: address.trim(),
          city: city.trim(),
          postalCode: postalCode.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        cardMeta: {
          brand: detectedBrand,
          lastFour: cleanNumber.slice(-4),
          cardHolder: cardHolder.trim().toUpperCase(),
          expMonth,
          expYear,
          installments,
        },
      }),
    );
  };

  return (
    <Modal
      isOpen={step === 2}
      title="Card & Delivery Details"
      subtitle="Step 2 of 4 — Encrypted credit card checkout"
      onClose={() => dispatch(goToStep(1))}
    >
      <form className="checkout-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
        <div className="form-section">
          <div className="section-heading-row">
            <h3 className="section-heading">
              <Lock size={16} /> Payment Info
            </h3>
            <CardLogos detectedBrand={detectedBrand} />
          </div>

          <label className="field-label">
            Card Number
            <input
              type="text"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="4242 4242 4242 4242"
              value={cardNumber}
              onChange={(e) => {
                markTouched('cardNumber');
                setCardNumber(formatCardNumber(e.target.value));
              }}
              onBlur={() => markTouched('cardNumber')}
              className={`field-input ${touched.cardNumber && fieldErrors.cardNumber ? 'has-error' : ''}`}
            />
            {touched.cardNumber && fieldErrors.cardNumber ? (
              <span className="field-error">{fieldErrors.cardNumber}</span>
            ) : null}
          </label>

          <div className="field-row-2">
            <label className="field-label">
              Expiry (MM/YY)
              <input
                type="text"
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="12/29"
                value={expiry}
                onChange={(e) => {
                  markTouched('expiry');
                  setExpiry(formatExpiryInput(e.target.value));
                }}
                onBlur={() => markTouched('expiry')}
                className={`field-input ${touched.expiry && fieldErrors.expiry ? 'has-error' : ''}`}
              />
              {touched.expiry && fieldErrors.expiry ? (
                <span className="field-error">{fieldErrors.expiry}</span>
              ) : null}
            </label>

            <label className="field-label">
              CVC
              <input
                type="password"
                inputMode="numeric"
                autoComplete="cc-csc"
                maxLength={4}
                placeholder="123"
                value={cvc}
                onChange={(e) => {
                  markTouched('cvc');
                  setCvc(sanitizeDigits(e.target.value).slice(0, 4));
                }}
                onBlur={() => markTouched('cvc')}
                className={`field-input ${touched.cvc && fieldErrors.cvc ? 'has-error' : ''}`}
              />
              {touched.cvc && fieldErrors.cvc ? (
                <span className="field-error">{fieldErrors.cvc}</span>
              ) : null}
            </label>
          </div>

          <div className="field-row-2">
            <label className="field-label">
              Cardholder Name
              <input
                type="text"
                autoComplete="cc-name"
                placeholder="JANE DOE"
                value={cardHolder}
                onChange={(e) => {
                  markTouched('cardHolder');
                  setCardHolder(e.target.value);
                }}
                onBlur={() => markTouched('cardHolder')}
                className={`field-input ${touched.cardHolder && fieldErrors.cardHolder ? 'has-error' : ''}`}
              />
              {touched.cardHolder && fieldErrors.cardHolder ? (
                <span className="field-error">{fieldErrors.cardHolder}</span>
              ) : null}
            </label>

            <label className="field-label">
              Installments
              <select
                value={installments}
                onChange={(e) => setInstallments(Number(e.target.value))}
                className="field-input"
              >
                {INSTALLMENT_OPTIONS.map((count) => (
                  <option key={count} value={count}>
                    {count} {count === 1 ? 'installment' : 'installments'}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="form-section">
          <h3 className="section-heading">
            <Truck size={16} /> Customer &amp; Delivery Info
          </h3>

          <label className="field-label">
            Full Name
            <input
              type="text"
              autoComplete="name"
              placeholder="Jane Doe"
              value={fullName}
              onChange={(e) => {
                markTouched('fullName');
                setFullName(e.target.value);
              }}
              onBlur={() => markTouched('fullName')}
              className={`field-input ${touched.fullName && fieldErrors.fullName ? 'has-error' : ''}`}
            />
            {touched.fullName && fieldErrors.fullName ? (
              <span className="field-error">{fieldErrors.fullName}</span>
            ) : null}
          </label>

          <div className="field-row-2">
            <label className="field-label">
              Email
              <input
                type="email"
                autoComplete="email"
                placeholder="jane@example.com"
                value={email}
                onChange={(e) => {
                  markTouched('email');
                  setEmail(e.target.value);
                }}
                onBlur={() => markTouched('email')}
                className={`field-input ${touched.email && fieldErrors.email ? 'has-error' : ''}`}
              />
              {touched.email && fieldErrors.email ? (
                <span className="field-error">{fieldErrors.email}</span>
              ) : null}
            </label>

            <label className="field-label">
              Phone
              <input
                type="tel"
                autoComplete="tel"
                placeholder="3001234567"
                value={phone}
                onChange={(e) => {
                  markTouched('phone');
                  setPhone(e.target.value);
                }}
                onBlur={() => markTouched('phone')}
                className={`field-input ${touched.phone && fieldErrors.phone ? 'has-error' : ''}`}
              />
              {touched.phone && fieldErrors.phone ? (
                <span className="field-error">{fieldErrors.phone}</span>
              ) : null}
            </label>
          </div>

          <label className="field-label">
            Shipping Address
            <input
              type="text"
              autoComplete="street-address"
              placeholder="Calle 100 # 15-20"
              value={address}
              onChange={(e) => {
                markTouched('address');
                setAddress(e.target.value);
              }}
              onBlur={() => markTouched('address')}
              className={`field-input ${touched.address && fieldErrors.address ? 'has-error' : ''}`}
            />
            {touched.address && fieldErrors.address ? (
              <span className="field-error">{fieldErrors.address}</span>
            ) : null}
          </label>

          <div className="field-row-2">
            <label className="field-label">
              City
              <input
                type="text"
                autoComplete="address-level2"
                placeholder="Bogota"
                value={city}
                onChange={(e) => {
                  markTouched('city');
                  setCity(e.target.value);
                }}
                onBlur={() => markTouched('city')}
                className={`field-input ${touched.city && fieldErrors.city ? 'has-error' : ''}`}
              />
              {touched.city && fieldErrors.city ? (
                <span className="field-error">{fieldErrors.city}</span>
              ) : null}
            </label>

            <label className="field-label">
              Postal Code (Optional)
              <input
                type="text"
                autoComplete="postal-code"
                placeholder="110111"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="field-input"
              />
            </label>
          </div>

          <label className="field-label">
            Notes (Optional)
            <input
              type="text"
              placeholder="Leave with concierge"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="field-input"
            />
          </label>
        </div>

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
            onClick={() => dispatch(goToStep(1))}
          >
            Back
          </button>
          <button
            type="submit"
            className="primary-button"
            disabled={!isFormValid || isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="spin" />
                <span>Creating order...</span>
              </>
            ) : (
              <span>Continue to Summary</span>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
