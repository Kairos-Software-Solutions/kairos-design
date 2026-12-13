'use client';

import type { ReactNode } from 'react';

/**
 * The parts of a checkout people already know from Stripe Checkout: a large
 * price, an order with ruled totals, and on a phone a summary row that folds
 * the order away so the payment form is on the first screen.
 *
 * Generic on purpose: the caller formats every amount (one money formatter
 * per app, and the currency is the app's) and writes every word. Amounts are
 * set in body type with tabular figures, never the monospace figure face.
 */

export interface PriceDisplayProps {
  /** The amount, formatted: `TT$50.00`. */
  amount: string;
  /** What it is per, in words: `per month`. Leave out for a one-off price. */
  period?: string;
  /** A line under the price: `Billed yearly at TT$540.00`. */
  note?: ReactNode;
}

/** The large price at the top of an order. */
export function PriceDisplay({ amount, period, note }: PriceDisplayProps) {
  return (
    <div className="kairos-price">
      <p className="kairos-price-line">
        <span className="kairos-price-amount">{amount}</span>
        {period ? <span className="kairos-price-period">{period}</span> : null}
      </p>
      {note ? <p className="kairos-price-note">{note}</p> : null}
    </div>
  );
}

export interface OrderLine {
  /** Stable key; defaults to the line's position. */
  id?: string;
  /** What is being bought: `Kairos Mail Standard`. */
  label: ReactNode;
  /** A line under the label: `Monthly`, or the − and + of an extra. */
  detail?: ReactNode;
  /** The amount, formatted. */
  amount: string;
}

export interface OrderDiscount {
  /** The code or the offer, as the tag reads: `LAUNCH20`. */
  label: string;
  /** What it takes off, formatted, with its minus sign: `−TT$10.00`. */
  amount: string;
  /** A line under the tag: `20% off for 3 months`. */
  detail?: ReactNode;
  /** Shows a remove control on the tag. */
  onRemove?: () => void;
  /** The remove control's accessible name. Default `Remove {label}`. */
  removeLabel?: string;
}

export interface OrderSummaryProps {
  /** The order's lines, in the order they were chosen. */
  lines: OrderLine[];
  /** `Subtotal` and its amount. Leave out for a single line with nothing taken off or added. */
  subtotal?: string;
  /** A discount, shown as a tag in the totals. */
  discount?: OrderDiscount;
  /**
   * Tax, as a line: `{ label: 'VAT (12.5%)', amount: 'TT$5.63' }`. Pass it only
   * when the quote has a tax line; a summary never invents one.
   */
  tax?: { label: ReactNode; amount: string };
  /** The total. `label` defaults to `Total due today`. */
  total: { label?: ReactNode; amount: string };
  /**
   * What happens next, always shown for a subscription even when it is the
   * same amount: `Then TT$56.25 per month from 13 January 2027`.
   */
  then?: ReactNode;
  /** Anything after the totals: "Add a code" and its field. */
  children?: ReactNode;
}

/**
 * An order and its totals. Lines, then a rule, then subtotal, discount as a
 * removable tag, tax as a line, and the total in bold behind its own rule.
 *
 * A `dl`: each label is a term and each amount its description, so the
 * totals read in pairs to assistive technology.
 */
export default function OrderSummary({ lines, subtotal, discount, tax, total, then, children }: OrderSummaryProps) {
  return (
    <div className="kairos-order-summary">
      <dl className="kairos-order-lines">
        {lines.map((line, index) => (
          <div key={line.id ?? index} className="kairos-order-line">
            <dt className="kairos-order-label">
              {line.label}
              {line.detail ? <span className="kairos-order-detail">{line.detail}</span> : null}
            </dt>
            <dd className="kairos-order-amount">{line.amount}</dd>
          </div>
        ))}
      </dl>
      <dl className="kairos-order-totals">
        {subtotal ? (
          <div className="kairos-order-line">
            <dt className="kairos-order-label">Subtotal</dt>
            <dd className="kairos-order-amount">{subtotal}</dd>
          </div>
        ) : null}
        {discount ? (
          <div className="kairos-order-line">
            <dt className="kairos-order-label">
              <span className="kairos-order-tag">
                <span className="kairos-order-tag-label">{discount.label}</span>
                {discount.onRemove ? (
                  <button
                    type="button"
                    className="kairos-order-tag-remove"
                    aria-label={discount.removeLabel ?? `Remove ${discount.label}`}
                    onClick={discount.onRemove}
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
                      <path d="M2 2l6 6M8 2L2 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                    </svg>
                  </button>
                ) : null}
              </span>
              {discount.detail ? <span className="kairos-order-detail">{discount.detail}</span> : null}
            </dt>
            <dd className="kairos-order-amount">{discount.amount}</dd>
          </div>
        ) : null}
        {tax ? (
          <div className="kairos-order-line">
            <dt className="kairos-order-label">{tax.label}</dt>
            <dd className="kairos-order-amount">{tax.amount}</dd>
          </div>
        ) : null}
        <div className="kairos-order-line kairos-order-line--total">
          <dt className="kairos-order-label">{total.label ?? 'Total due today'}</dt>
          <dd className="kairos-order-amount">{total.amount}</dd>
        </div>
      </dl>
      {then ? <p className="kairos-order-then">{then}</p> : null}
      {children}
    </div>
  );
}

export interface SummaryFoldProps {
  /** What is being bought, short: `Mail Standard`. */
  title: ReactNode;
  /** The amount due now, with its word: `TT$56.25 today`. */
  amount: ReactNode;
  /** The word that opens it. Default `Details`. */
  openLabel?: string;
  /** The word that closes it. Default `Hide`. */
  closeLabel?: string;
  /** What it folds away: usually a `PriceDisplay` and an `OrderSummary`. */
  children: ReactNode;
  /** Open at first. Default closed, so the payment form is on the first screen. */
  defaultOpen?: boolean;
}

/**
 * The phone's one-row summary of an order — `Mail Standard · TT$56.25 today ·
 * Details` — that opens to the whole order. A `<details>`, so it works before
 * the page hydrates. The caller shows it on phones and the full order beside
 * the form on a desktop (`kairos-mobile-only` and `kairos-desktop-only`).
 */
export function SummaryFold({ title, amount, openLabel = 'Details', closeLabel = 'Hide', children, defaultOpen }: SummaryFoldProps) {
  return (
    <details className="kairos-summary-fold" open={defaultOpen}>
      <summary className="kairos-summary-fold-row">
        <span className="kairos-summary-fold-title">{title}</span>
        <span className="kairos-summary-fold-amount">{amount}</span>
        <span className="kairos-summary-fold-toggle" aria-hidden="true">
          <span className="kairos-summary-fold-open">{openLabel}</span>
          <span className="kairos-summary-fold-close">{closeLabel}</span>
        </span>
      </summary>
      <div className="kairos-summary-fold-body">{children}</div>
    </details>
  );
}
