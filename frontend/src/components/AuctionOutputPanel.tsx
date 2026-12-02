import type { AuctionState } from '../types/auction';
import { formatPaiseToRupees } from '../utils/currency';

interface AuctionOutputPanelProps {
  auction: AuctionState;
  currentUserId: string;
}

export default function AuctionOutputPanel({
  auction,
  currentUserId,
}: AuctionOutputPanelProps) {
  const { status, order_count, common_mid_price_paise, trade_count, trades = [] } = auction;

  return (
    <section className="card output-card" aria-labelledby="output-card-title">
      <div className="card-header">
        <h2 id="output-card-title">Auction Output</h2>
        <span className="meta-count">{order_count} Orders Submitted</span>
      </div>

      {status === 'OPEN' && (
        <div className="sealed-state">
          <div className="sealed-icon" aria-hidden="true">
            🔒
          </div>
          <h3>Order Book Sealed Until Close</h3>
          <p>
            All bids and asks remain hidden during the 5-minute batch window. Once the timer reaches{' '}
            <code>00:00</code>, crossing orders settle at the Uniform Marginal Mid-Price.
          </p>
        </div>
      )}

      {status === 'PROCESSING' && (
        <div className="sealed-state">
          <h3>Settling Batch Round...</h3>
          <p>Running deterministic matching engine and calculating Uniform Marginal Mid-Price.</p>
        </div>
      )}

      {status === 'COMPLETED' && (
        <div className="results-content">
          <div className="metrics-grid">
            <div className="metric-box metric-highlight">
              <span className="metric-label">Common Mid-Price</span>
              <span className="metric-value">
                {common_mid_price_paise !== null && common_mid_price_paise !== undefined
                  ? formatPaiseToRupees(common_mid_price_paise)
                  : 'No Clearing'}
              </span>
            </div>
            <div className="metric-box">
              <span className="metric-label">Total Units Traded</span>
              <span className="metric-value">{trade_count}</span>
            </div>
          </div>

          {trades.length === 0 ? (
            <div className="empty-trades">
              <p>No crossing orders in this round (all bids were below the lowest ask).</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="trades-table">
                <thead>
                  <tr>
                    <th>Trade ID</th>
                    <th>Buyer</th>
                    <th>Seller</th>
                    <th className="num">Bid</th>
                    <th className="num">Ask</th>
                    <th className="num">Clearing Mid-Price</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map((trade) => {
                    const isBuyerMe = trade.buyer_id === currentUserId;
                    const isSellerMe = trade.seller_id === currentUserId;
                    return (
                      <tr
                        key={trade.trade_id}
                        className={isBuyerMe || isSellerMe ? 'row-mine' : ''}
                      >
                        <td className="mono">{trade.trade_id}</td>
                        <td>
                          {trade.buyer_label ?? trade.buyer_id}
                          {isBuyerMe && <span className="you-tag">You</span>}
                        </td>
                        <td>
                          {trade.seller_label ?? trade.seller_id}
                          {isSellerMe && <span className="you-tag">You</span>}
                        </td>
                        <td className="num mono">{formatPaiseToRupees(trade.bid_price_paise)}</td>
                        <td className="num mono">{formatPaiseToRupees(trade.ask_price_paise)}</td>
                        <td className="num mono clearing-cell">
                          {formatPaiseToRupees(trade.execution_price_paise)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

