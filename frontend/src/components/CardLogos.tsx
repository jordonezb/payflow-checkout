import { CardBrand } from '@utils/card.utils';

interface CardLogosProps {
  detectedBrand: CardBrand;
}

/**
 * Renderiza los logotipos SVG propios de VISA y MasterCard destacando la marca detectada.
 */
export function CardLogos({ detectedBrand }: CardLogosProps): JSX.Element {
  return (
    <div className="card-logos" aria-label="Supported card brands">
      <span
        className={`card-logo-badge ${detectedBrand === 'VISA' ? 'is-active' : 'is-dimmed'}`}
        data-testid="logo-visa"
      >
        <svg viewBox="0 0 64 24" width="44" height="16" aria-hidden="true">
          <rect width="64" height="24" rx="4" fill="#1A1F71" />
          <text
            x="32"
            y="16"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="11"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
            letterSpacing="1"
          >
            VISA
          </text>
        </svg>
      </span>

      <span
        className={`card-logo-badge ${detectedBrand === 'MASTERCARD' ? 'is-active' : 'is-dimmed'}`}
        data-testid="logo-mastercard"
      >
        <svg viewBox="0 0 64 24" width="44" height="16" aria-hidden="true">
          <rect width="64" height="24" rx="4" fill="#0F172A" />
          <circle cx="25" cy="12" r="7" fill="#EB001B" />
          <circle cx="39" cy="12" r="7" fill="#F79E1B" fillOpacity="0.9" />
        </svg>
      </span>
    </div>
  );
}
