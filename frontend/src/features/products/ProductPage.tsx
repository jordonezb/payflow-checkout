import { CreditCard, Minus, Package, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { ProductItem } from '../../services/api';
import { formatCurrencyFromCents } from '../../utils/formatters';
import { loadProducts } from './productsSlice';
import { startCheckoutForProduct } from '../checkout/checkoutSlice';

/**
 * Paso 1: Página de producto y catálogo con stock en tiempo real y botón "Pay with credit card".
 */
export function ProductPage(): JSX.Element {
  const dispatch = useAppDispatch();
  const { items, fees, loading, error } = useAppSelector((state) => state.products);
  const selectedProductId = useAppSelector((state) => state.checkout.selectedProductId);
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const getQty = (product: ProductItem): number => {
    const current = quantities[product.id] ?? 1;
    if (product.stock <= 0) {
      return 1;
    }
    return Math.min(current, product.stock);
  };

  const updateQty = (product: ProductItem, delta: number): void => {
    const next = Math.max(1, Math.min(product.stock, getQty(product) + delta));
    setQuantities((prev) => ({ ...prev, [product.id]: next }));
  };

  const handlePayClick = (product: ProductItem): void => {
    dispatch(
      startCheckoutForProduct({
        productId: product.id,
        quantity: getQty(product),
      }),
    );
  };

  return (
    <section className="store-section" aria-label="Product catalog">
      <header className="store-header">
        <div className="brand-pill">
          <ShieldCheck size={16} />
          <span>PayFlow Secure Store</span>
        </div>
        <h1 className="store-title">Featured Tech Gear</h1>
        <p className="store-subtitle">
          Select a product and pay securely with your credit card.
        </p>
      </header>

      {loading && items.length === 0 ? (
        <div className="state-box" role="status">
          <RefreshCw size={24} className="spin" />
          <p>Loading catalog...</p>
        </div>
      ) : null}

      {error ? (
        <div className="state-box state-error-box" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void dispatch(loadProducts())}
          >
            Retry
          </button>
        </div>
      ) : null}

      <div className="products-grid">
        {items.map((product) => {
          const qty = getQty(product);
          const outOfStock = product.stock <= 0;
          const isSelected = selectedProductId === product.id;

          return (
            <article
              key={product.id}
              className={`product-card ${isSelected ? 'is-selected' : ''}`}
              data-testid={`product-card-${product.id}`}
            >
              <div className="product-image-wrap">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="product-image"
                  loading="lazy"
                />
                <span
                  className={`stock-badge ${outOfStock ? 'is-empty' : 'is-available'}`}
                  data-testid={`product-stock-${product.id}`}
                >
                  <Package size={14} />
                  {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
                </span>
              </div>

              <div className="product-body">
                <h2 className="product-name">{product.name}</h2>
                <p className="product-description">{product.description}</p>

                <div className="product-price-row">
                  <span className="product-price">
                    {formatCurrencyFromCents(product.priceInCents, product.currency)}
                  </span>
                  <span className="fee-hint">
                    + {formatCurrencyFromCents(fees.baseFeeInCents + fees.deliveryFeeInCents, fees.currency)} fees
                  </span>
                </div>

                <div className="quantity-row">
                  <span className="quantity-label">Quantity</span>
                  <div className="quantity-controls">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => updateQty(product, -1)}
                      disabled={outOfStock || qty <= 1}
                      aria-label={`Decrease quantity for ${product.name}`}
                    >
                      <Minus size={16} />
                    </button>
                    <span className="qty-value" data-testid={`qty-${product.id}`}>
                      {qty}
                    </span>
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => updateQty(product, 1)}
                      disabled={outOfStock || qty >= product.stock}
                      aria-label={`Increase quantity for ${product.name}`}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="primary-button"
                  disabled={outOfStock}
                  onClick={() => handlePayClick(product)}
                >
                  <CreditCard size={18} />
                  <span>Pay with credit card</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
