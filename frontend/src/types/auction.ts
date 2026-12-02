export type OrderSide = 'BUY' | 'SELL';

export type AuctionStatus = 'OPEN' | 'PROCESSING' | 'COMPLETED';

export interface AuthUser {
  id: string;
  email: string;
  isOrganizer: boolean;
}

export interface UserOrder {
  auction_id: string;
  participant_id: string;
  side: OrderSide;
  price_paise: number;
  quantity: 1;
  timestamp: string;
}

export interface MatchedTrade {
  trade_id: string;
  buyer_id: string;
  buyer_label?: string;
  seller_id: string;
  seller_label?: string;
  bid_price_paise: number;
  ask_price_paise: number;
  execution_price_paise: number;
  quantity: 1;
}

export interface AuctionState {
  auction_id: string;
  status: AuctionStatus;
  start_time: string;
  end_time: string;
  server_time: string;
  order_count: number;
  my_order: UserOrder | null;
  common_mid_price_paise: number | null;
  trade_count: number;
  trades: MatchedTrade[];
}

export interface SubmitOrderPayload {
  auctionId: string;
  side: OrderSide;
  pricePaise: number;
}

