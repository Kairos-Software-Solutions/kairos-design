/**
 * One money format for every Kairos app.
 *
 * On a screen, in an email and on a document, money carries its symbol with no
 * space: `TT$1,234.50`, `US$1,234.50`. The symbol always says whose dollar it
 * is. In Trinidad and Tobago a bare `$` is ambiguous between TTD and USD, and
 * on an invoice that ambiguity is commercial risk rather than a style
 * preference.
 *
 * An export, and a table that mixes currencies, carries the three-letter code
 * instead: `TTD 1,234.50`, with `{ style: 'code' }`.
 *
 * Exact amounts are held in integer minor units, never in a float. `0.1 + 0.2`
 * is the reason: a total assembled from floats drifts by a cent somewhere past
 * the hundredth line, and an invoice that does not add up is not a rounding
 * bug to the person holding it.
 */

/**
 * ISO 4217 minor units for the currencies Kairos apps actually handle.
 *
 * An explicit table rather than a default of 2, because the default is wrong
 * for JPY and being wrong there is silent: an amount comes out a hundred times
 * too large and nothing throws. Add a row when an app needs one.
 */
const MINOR_UNITS = {
  TTD: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
  CAD: 2,
  JPY: 0,
} as const;

export type Currency = keyof typeof MINOR_UNITS;

export const DEFAULT_CURRENCY: Currency = 'TTD';

/**
 * How each currency is written on a screen.
 *
 * Written down rather than asked of `Intl`, whose answer moves with the
 * locale: TTD is `$` in `en-TT` and `TTD` in `en-US`, and USD is `US$` in one
 * and `$` in the other. These are `en-TT`'s symbols, which Commerce already
 * prints, with TTD as `TT$`. A currency with no row prints its code, so
 * nothing ever prints a bare `$`.
 */
const SYMBOLS: Readonly<Record<string, string>> = {
  TTD: 'TT$',
  USD: 'US$',
  CAD: 'CA$',
  EUR: '€',
  GBP: '£',
  JPY: 'JP¥',
  AUD: 'A$',
  NZD: 'NZ$',
  HKD: 'HK$',
  TWD: 'NT$',
  XCD: 'EC$',
  BRL: 'R$',
  MXN: 'MX$',
  CNY: 'CN¥',
  INR: '₹',
  KRW: '₩',
  PHP: '₱',
  ILS: '₪',
  VND: '₫',
};

/**
 * Decimal places ISO 4217 gives the currencies that do not have two. Only for
 * printing: `MINOR_UNITS` stays the list a caller may compute in. Written down
 * because browsers disagree with ISO, and with each other, on some of them.
 */
const NO_DECIMALS = 'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF'.split(' ');
const THREE_DECIMALS = 'BHD IQD JOD KWD LYD OMR TND'.split(' ');

function decimalsOf(code: string): number {
  if (NO_DECIMALS.includes(code)) return 0;
  return THREE_DECIMALS.includes(code) ? 3 : 2;
}

/** The most decimal places a unit price or a source amount may carry. */
const MOST_DECIMALS = 6;

export interface MoneyStyleOptions {
  /**
   * `symbol`, the default, is for anything a person reads: `TT$1,234.50`.
   * `code` is for exports and tables that mix currencies: `TTD 1,234.50`, with
   * a non-breaking space.
   *
   * A negative amount takes the true minus in `symbol`, `−TT$1,234.50`, as the
   * checkout's order summary does. In `code` it takes a plain hyphen,
   * `-TTD 1,234.50`, which is the only minus a spreadsheet knows.
   */
  style?: 'symbol' | 'code';
}

export interface MoneyOptions extends MoneyStyleOptions {
  /**
   * The price of one unit: at least the currency's own decimals, and every
   * place past them up to six. `TT$0.005` an email, never `TT$0.01`.
   */
  unitPrice?: boolean;
}

/** The sign, the currency and the digits, in the one order they are written. */
function write(negative: boolean, code: string, digits: string, style: MoneyStyleOptions['style'] = 'symbol'): string {
  // An amount that rounds to nothing is not a negative one.
  const signed = negative && /[1-9]/.test(digits);
  if (style === 'code') return `${signed ? '-' : ''}${code}\u00a0${digits}`;
  return `${signed ? '\u2212' : ''}${SYMBOLS[code] ?? `${code}\u00a0`}${digits}`;
}

function normalizeCode(currency: string): string {
  const normalized = currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalized)) {
    throw new Error(`Currency must be a three-letter ISO code (received '${currency}').`);
  }
  return normalized;
}

export function validateCurrency(currency: string): Currency {
  const normalized = normalizeCode(currency);
  if (!(normalized in MINOR_UNITS)) {
    throw new Error(
      `Currency '${normalized}' has no minor-unit entry. Add it to MINOR_UNITS in the ` +
        `kairos-design registry rather than guessing two decimal places.`
    );
  }
  return normalized as Currency;
}

function decimalStringToMinor(amount: string, minorUnits: number): number {
  const match = amount.trim().match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
  if (!match) {
    throw new Error(`Invalid monetary amount '${amount}'.`);
  }

  const [, sign, wholeDigits, fraction = ''] = match;
  if (fraction.length > minorUnits) {
    throw new Error(`Amount '${amount}' has more than ${minorUnits} decimal places.`);
  }

  const scale = BigInt(10) ** BigInt(minorUnits);
  const whole = BigInt(wholeDigits);
  const padded = fraction.padEnd(minorUnits, '0');
  const fractional = padded ? BigInt(padded) : BigInt(0);
  const value = (whole * scale + fractional) * (sign === '-' ? BigInt(-1) : BigInt(1));

  if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new Error(`Amount '${amount}' exceeds the safe integer range.`);
  }

  return Number(value);
}

/** An exact decimal amount as integer minor units, without float rounding. */
export function toMinor(amount: number | string, currency: string = DEFAULT_CURRENCY): number {
  const validated = validateCurrency(currency);
  const minorUnits = MINOR_UNITS[validated];

  if (typeof amount === 'number') {
    if (!Number.isFinite(amount)) {
      throw new Error('Monetary amount must be finite.');
    }
    const scaled = amount * 10 ** minorUnits;
    const rounded = Math.round(scaled);
    if (Math.abs(scaled - rounded) > Number.EPSILON * Math.max(1, Math.abs(scaled)) * 4) {
      throw new Error(`Amount '${amount}' has more than ${minorUnits} decimal places.`);
    }
    if (!Number.isSafeInteger(rounded)) {
      throw new Error(`Amount '${amount}' exceeds the safe integer range.`);
    }
    return rounded;
  }

  return decimalStringToMinor(amount, minorUnits);
}

export function fromMinor(minor: number, currency: string = DEFAULT_CURRENCY): number {
  const validated = validateCurrency(currency);
  if (!Number.isSafeInteger(minor)) {
    throw new Error('Minor-unit amount must be a safe integer.');
  }
  return minor / 10 ** MINOR_UNITS[validated];
}

/**
 * The amount a person typed, in minor units, or null when it is not an amount.
 *
 * `toMinor` throws, correctly — a caller computing money must not be handed a
 * guess. But at a request boundary that throw is a 500, and the person sees
 * "the payment was not updated" for typing `1,000`, the thousands format the
 * app itself displays. Null is the same refusal in a form the boundary can
 * turn into a sentence.
 */
export function toMinorOrNull(value: unknown, currency: string = DEFAULT_CURRENCY): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  try {
    return toMinor(value, currency);
  } catch {
    return null;
  }
}

/**
 * A money bound somebody typed into a filter.
 *
 * The idiom this replaces read `Number(text)` and skipped the bound when the
 * result was `NaN`, so typing `m` into Maximum amount dropped the filter and
 * rendered the whole ledger while the box still showed `m`. The control did
 * not fail; it lied. A refusal has to come back as something the field can say.
 */
export function parseAmountFilter(
  text: string,
  currency: string = DEFAULT_CURRENCY
): { value: number | null; error: string | null } {
  const trimmed = text.trim();
  if (trimmed === '') return { value: null, error: null };
  const minor = toMinorOrNull(trimmed, currency);
  if (minor === null || minor < 0) {
    return { value: null, error: 'Enter an amount, like 250 or 250.00.' };
  }
  return { value: fromMinor(minor, currency), error: null };
}

/**
 * `TT$8,500.00`. The one money format.
 *
 * `formatMoney(8500, 'USD')` is `US$8,500.00`, and
 * `formatMoney(8500, 'USD', { style: 'code' })` is `USD 8,500.00`.
 *
 * The text depends on the arguments alone, never on the machine's language or
 * region. It does not stop a line breaking inside the digits, which is what
 * `.kairos-figure` is for: `TT$41,800.` above `00` reads as two numbers.
 */
export function formatMoney(
  amount: number | string,
  currency: string = DEFAULT_CURRENCY,
  options: MoneyOptions = {}
): string {
  const code = normalizeCode(currency);
  const numeric = typeof amount === 'string' ? Number(amount) : amount;
  if (!Number.isFinite(numeric)) {
    throw new Error(`Invalid monetary amount '${amount}'.`);
  }

  const decimals = decimalsOf(code);
  // `en-US` for its grouping and its point, not for its currency style. Every
  // runtime carries it, where a server built with less language data does not
  // carry `en-TT`.
  const digits = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: options.unitPrice ? MOST_DECIMALS : decimals,
  }).format(Math.abs(numeric));
  return write(numeric < 0, code, digits, options.style);
}

/**
 * Format a decimal received from a source such as a statement or payment
 * gateway without converting it through Number. Source values may be larger
 * than a JavaScript safe integer and may carry up to six decimal places, all
 * of which print.
 */
export function formatSourceMoney(
  decimal: string,
  currency: string = DEFAULT_CURRENCY,
  options: MoneyStyleOptions = {}
): string {
  const validated = validateCurrency(currency);
  if (typeof decimal !== 'string' || decimal.length > 80) {
    throw new Error(`Invalid monetary amount '${decimal}'.`);
  }

  const match = decimal.trim().match(/^([+-]?)(\d+)(?:\.(\d{1,6}))?$/);
  if (!match) throw new Error(`Invalid monetary amount '${decimal}'.`);

  const [, sign, wholeDigits, fraction = ''] = match;
  const grouped = wholeDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const shownFraction = fraction.padEnd(MINOR_UNITS[validated], '0');
  const digits = `${grouped}${shownFraction ? `.${shownFraction}` : ''}`;
  return write(sign === '-', validated, digits, options.style);
}

/** `TT$8,500.00` from integer minor units, which is how amounts are stored. */
export function formatMinor(
  minor: number,
  currency: string = DEFAULT_CURRENCY,
  options: MoneyStyleOptions = {}
): string {
  return formatMoney(fromMinor(minor, currency), currency, options);
}
