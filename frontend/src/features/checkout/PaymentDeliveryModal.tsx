import { Lock, Truck } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { CardLogos } from '../../components/CardLogos';
import { Modal } from '../../components/Modal';
import { detectCardBrand } from '../../utils/cardBrand';
import { formatCardNumberInput, formatExpiryInput } from '../../utils/formatters';
import { isValidCvv, isValidExpiry, isValidLuhn, sanitizeDigits } from '../../utils/luhn';
import { goToStep, savePaymentAndDeliveryStep } from './checkoutSlice';

export interface EphemeralCardData {
  number: string;
  cvc: string;
}

interface PaymentDeliveryModalProps {
  ephemeralCard: EphemeralCardData;
  onUpdateEphemeralCard: (card: EphemeralCardData) => void;
}

/**
 * Paso 2: Modal de tarjeta de crédito (validación Luhn + logos VISA/MasterCard) y datos de delivery.
 */
export function PaymentDeliveryModal({
  ephemeralCard,
  onUpdateEphemeralCard,
}: PaymentDeliveryModalProps): JSX.Element {
  const dispatch = useAppDispatch();
  const { step, delivery, cardMeta } = useAppSelector((state) => state.checkout);

  const [cardNumber, setCardNumber] = useState(formatCardNumberInput(ephemeralCard.number));
  const [cvv, setCvv] = useState(ephemeralCard.cvc);
  const [expiry, setExpiry] = useState(
    cardMeta.expMonth && cardMeta.expYear ? `${cardMeta.expMonth}/${cardMeta.expYear}` : '',
  );
  const [cardHolder, setCardHolder] = useState(cardMeta.cardHolder);
  const [installments, setInstallments] = useState(cardMeta.installments || 1);

  const [fullName, setFullName] = useState(delivery.fullName);
  const [email, setEmail] = useState(delivery.email);
  const [phone, setPhone] = useState(delivery.phone);
  const [address, setAddress] = useState(delivery.address);
  const [city, setCity] = useState(delivery.city);
  const [postalCode, setPostalCode] = useState(delivery.postalCode ?? '');
  const [notes, setNotes] = useState(delivery.notes ?? '');

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Sincroniza campos no sensibles si se restauró el estado desde localStorage
  useEffect(() => {
    if (step === 2) {
      setCardNumber(formatCardNumberInput(ephemeralCard.number));
      setCvv(ephemeralCard.cvc);
      if (cardMeta.expMonth && cardMeta.expYear) {
        setExpiry(`${cardMeta.expMonth}/${cardMeta.expYear}`);
      }
      setCardHolder(cardMeta.cardHolder);
      setInstallments(cardMeta.installments || 1);
      setFullName(delivery.fullName);
      setEmail(delivery.email);
      setPhone(delivery.phone);
      setAddress(delivery.address);
      setCity(delivery.city);
      setPostalCode(delivery.postalCode ?? '');
      setNotes(delivery.notes ?? '');
    }
  }, [step, ephemeralCard.number, ephemeralCard.cvc, cardMeta, delivery]);

  const detectedBrand = detectCardBrand(cardNumber);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    const cleanNumber = sanitizeDigits(cardNumber);
    const [expMonth = '', expYear = ''] = expiry.split('/');

    if (!isValidLuhn(cleanNumber)) {
      errors.cardNumber = 'Enter a valid credit card number (Luhn check failed)';
    }
    if (!isValidExpiry(expMonth, expYear)) {
      errors.expiry = 'Enter a valid future expiry date (MM/YY)';
    }
    if (!isValidCvv(cvv)) {
      errors.cvv = 'Enter a valid 3 or 4 digit CVV';
    }
    if (!cardHolder.trim()) {
      errors.cardHolder = 'Cardholder name is required';
    }
    if (!fullName.trim()) {
      errors.fullName = 'Full name is required';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Valid email address is required';
    }
    if (!/^\+?\d{7,15}$/.test(phone.trim())) {
      errors.phone = 'Phone must have 7 to 15 digits';
    }
    if (!address.trim()) {
      errors.address = 'Delivery address is required';
    }
    if (!city.trim()) {
      errors.city = 'City is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (!validate()) {
      return;
    }

    const cleanNumber = sanitizeDigits(cardNumber);
    const [expMonth = '', expYear = ''] = expiry.split('/');

    // Los datos sensibles PAN y CVV permanecen solo en memoria volátil, nunca en localStorage
    onUpdateEphemeralCard({
      number: cleanNumber,
      cvc: sanitizeDigits(cvv),
    });

    dispatch(
      savePaymentAndDeliveryStep({
        delivery: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          notes: notes.trim(),
        },
        cardMeta: {
          cardHolder: cardHolder.trim().toUpperCase(),
          expMonth,
          expYear,
          installments,
          brand: detectedBrand,
          lastFour: cleanNumber.slice(-4),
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
      <form className="checkout-form" onSubmit={handleSubmit} noValidate>
        <div className="form-section">
          <div className="section-heading-row">
            <h3 className="section-heading">
              <Lock size={16} /> Credit Card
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
              onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
              className={`field-input ${formErrors.cardNumber ? 'has-error' : ''}`}
            />
            {formErrors.cardNumber ? (
              <span className="field-error">{formErrors.cardNumber}</span>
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
                onChange={(e) => setExpiry(formatExpiryInput(e.target.value))}
                className={`field-input ${formErrors.expiry ? 'has-error' : ''}`}
              />
              {formErrors.expiry ? <span className="field-error">{formErrors.expiry}</span> : null}
            </label>

            <label className="field-label">
              CVV
              <input
                type="password"
                inputMode="numeric"
                autoComplete="cc-csc"
                maxLength={4}
                placeholder="123"
                value={cvv}
                onChange={(e) => setCvv(sanitizeDigits(e.target.value).slice(0, 4))}
                className={`field-input ${formErrors.cvv ? 'has-error' : ''}`}
              />
              {formErrors.cvv ? <span className="field-error">{formErrors.cvv}</span> : null}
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
                onChange={(e) => setCardHolder(e.target.value)}
                className={`field-input ${formErrors.cardHolder ? 'has-error' : ''}`}
              />
              {formErrors.cardHolder ? (
                <span className="field-error">{formErrors.cardHolder}</span>
              ) : null}
            </label>

            <label className="field-label">
              Installments
              <select
                value={installments}
                onChange={(e) => setInstallments(Number(e.target.value))}
                className="field-input"
              >
                {[1, 2, 3, 6, 12].map((count) => (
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
            <Truck size={16} /> Delivery Information
          </h3>

          <label className="field-label">
            Full Name
            <input
              type="text"
              autoComplete="name"
              placeholder="Jane Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={`field-input ${formErrors.fullName ? 'has-error' : ''}`}
            />
            {formErrors.fullName ? <span className="field-error">{formErrors.fullName}</span> : null}
          </label>

          <div className="field-row-2">
            <label className="field-label">
              Email
              <input
                type="email"
                autoComplete="email"
                placeholder="jane@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`field-input ${formErrors.email ? 'has-error' : ''}`}
              />
              {formErrors.email ? <span className="field-error">{formErrors.email}</span> : null}
            </label>

            <label className="field-label">
              Phone
              <input
                type="tel"
                autoComplete="tel"
                placeholder="3001234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`field-input ${formErrors.phone ? 'has-error' : ''}`}
              />
              {formErrors.phone ? <span className="field-error">{formErrors.phone}</span> : null}
            </label>
          </div>

          <label className="field-label">
            Shipping Address
            <input
              type="text"
              autoComplete="street-address"
              placeholder="Calle 100 # 15-20"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={`field-input ${formErrors.address ? 'has-error' : ''}`}
            />
            {formErrors.address ? <span className="field-error">{formErrors.address}</span> : null}
          </label>

          <div className="field-row-2">
            <label className="field-label">
              City
              <input
                type="text"
                autoComplete="address-level2"
                placeholder="Bogota"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={`field-input ${formErrors.city ? 'has-error' : ''}`}
              />
              {formErrors.city ? <span className="field-error">{formErrors.city}</span> : null}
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
            Delivery Notes (Optional)
            <input
              type="text"
              placeholder="Apartment or gate instructions"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="field-input"
            />
          </label>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => dispatch(goToStep(1))}
          >
            Back
          </button>
          <button type="submit" className="primary-button">
            Continue to Summary
          </button>
        </div>
      </form>
    </Modal>
  );
}
