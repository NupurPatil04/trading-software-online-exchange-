import type { AuctionState, SubmitOrderPayload, UserOrder } from '../types/auction';
import { getIdToken } from './auth';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiError('VITE_API_BASE_URL is not configured in your .env file.', 0);
  }

  const token = await getIdToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const rawMsg = data.message ?? data.error;
    const message =
      typeof rawMsg === 'string' ? rawMsg : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export function getCurrentAuction(): Promise<AuctionState> {
  return request<AuctionState>('/auction/current', { method: 'GET' });
}

export function submitOrder({
  auctionId,
  side,
  pricePaise,
}: SubmitOrderPayload): Promise<UserOrder> {
  return request<UserOrder>('/auction/submit-order', {
    method: 'POST',
    body: JSON.stringify({
      auction_id: auctionId,
      side,
      price_paise: pricePaise,
    }),
  });
}

export function startNewRound(): Promise<AuctionState> {
  return request<AuctionState>('/auction/start', { method: 'POST' });
}

export function getAuctionResults(auctionId: string): Promise<AuctionState> {
  const query = encodeURIComponent(auctionId);
  return request<AuctionState>(`/auction/results?auction_id=${query}`, { method: 'GET' });
}

