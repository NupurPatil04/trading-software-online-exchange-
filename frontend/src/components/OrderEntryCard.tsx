import { useState, type FormEvent } from 'react';
import type { AuctionState, OrderSide, UserOrder } from '../types/auction';
import { formatPaiseToRupees, parseRupeesToPaise } from '../utils/currency';

interface OrderEntryCardProps {
  auction: AuctionState;
  myOrder: UserOrder | null;
  onSubmitOrder: (payload: { side: OrderSide; pricePaise: number }) => Promise<void>;
  isSubmitting: boolean;
}

export default function OrderEntryCard({
  auction,
  myOrder,
  onSubmitOrder,
  isSubmitting,
}: OrderEntryCardProps) {
  const [side, setSide] = useState<OrderSide>('BUY');
  const [priceInput, setPriceInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isRoundOpen = auction.status === 'OPEN';

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsed = parseRupeesToPaise(priceInput);
    if (parsed.error !== null) {
      setError(parsed.error);
      return;
    }

    try {
      await onSubmitOrder({ side, pricePaise: parsed.paise });
      setPriceInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order.');
    }
  }

  return (
    <section className="card order-card" aria-labelledby="order-card-title">
      <div className="card-header">
        <h2 id="order-card-title">Order Entry</h2>
        <span className="unit-badge">Fixed: 1 Unit</span>
      </div>

      {myOrder ? (
        <div className="locked-order-box" role="status">
          <div className="locked-pill">LOCKED FOR ROUND {auction.auction_id}</div>
          <p className="locked-summary">
            Submitted:{' '}
            <strong className={myOrder.side === 'BUY' ? 'text-buy' : 'text-sell'}>
              {myOrder.side}
            </strong>{' '}
            @ <strong>{formatPaiseToRupees(myOrder.price_paise)}</strong>
          </p>
          <p className="locked-note">
            Strict 1-order-per-round rule active. Your order cannot be modified or canceled.
          </p>
        </div>
      ) : !isRoundOpen ? (
        <div className="closed-order-box">
          <p>
            Round <strong>{auction.auction_id}</strong> is <strong>{auction.status}</strong>. Order
            submissions are closed.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="order-form" noValidate>
          <div className="field-group">
            <label className="field-label">1. Select Side</label>
            <div className="side-toggle" role="group" aria-label="Order side">
              <button
                type="button"
                className={`side-btn ${side === 'BUY' ? 'side-btn-buy-active' : ''}`}
                onClick={() => setSide('BUY')}
                disabled={isSubmitting}
              >
                BUY
              </button>
              <button
                type="button"
                className={`side-btn ${side === 'SELL' ? 'side-btn-sell-active' : ''}`}
                onClick={() => setSide('SELL')}
                disabled={isSubmitting}
              >
                SELL
              </button>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="price-input">
              2. Limit Price (₹)
            </label>
            <div className="price-input-wrap">
              <span className="currency-prefix">₹</span>
              <input
                id="price-input"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 40.00"
                value={priceInput}
                onChange={(e) => {
                  setPriceInput(e.target.value);
                  if (error) setError(null);
                }}
                disabled={isSubmitting}
                autoComplete="off"
              />
            </div>
            <span className="field-hint">
              Tick size: ₹0.02 (stored internally as exact integer paise).
            </span>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className={`submit-btn ${side === 'BUY' ? 'submit-buy' : 'submit-sell'}`}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Submitting...' : `Place ${side} Order (1 Unit)`}
          </button>
        </form>
      )}
    </section>
  );
}

