/**
 * Integer paise currency utilities.
 * Avoids IEEE-754 floating-point rounding bugs by parsing strings directly.
 */

export const TICK_SIZE_PAISE = 2; // ₹0.02 tick ensures (bid + ask) / 2 is always exact integer paise
export const MAX_PRICE_PAISE = 100_000_000; // ₹10,00,000.00 upper bound

export type ParsePriceResult =
  | { paise: number; error: null }
  | { paise: null; error: string };

/**
 * Parses a Rupee string (e.g., "40", "37.50") into integer paise.
 */
export function parseRupeesToPaise(rawInput: string): ParsePriceResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { paise: null, error: 'Enter a price in Rupees.' };
  }

  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return {
      paise: null,
      error: 'Enter a valid positive amount with up to 2 decimal places (e.g., 42.50).',
    };
  }

  const [rupeePart, paisePart = ''] = trimmed.split('.');
  const paddedPaise = paisePart.padEnd(2, '0');
  const paise = Number(rupeePart) * 100 + Number(paddedPaise);

  if (!Number.isSafeInteger(paise) || paise <= 0) {
    return { paise: null, error: 'Price must be greater than ₹0.00.' };
  }

  if (paise > MAX_PRICE_PAISE) {
    return { paise: null, error: 'Price exceeds maximum allowed limit (₹10,00,000.00).' };
  }

  if (paise % TICK_SIZE_PAISE !== 0) {
    return {
      paise: null,
      error: 'Price must be a multiple of ₹0.02 (even paise) for exact mid-price clearing.',
    };
  }

  return { paise, error: null };
}

/**
 * Formats integer paise into Indian Rupee string (e.g., 3750 -> "₹37.50").
 */
export function formatPaiseToRupees(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return '—';
  const rupees = Math.floor(paise / 100);
  const remPaise = Math.abs(paise % 100);
  return `₹${rupees.toLocaleString('en-IN')}.${String(remPaise).padStart(2, '0')}`;
}

