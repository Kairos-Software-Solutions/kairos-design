import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import OrderSummary, { PriceDisplay, SummaryFold } from '../../dist/react/OrderSummary';
import Button from '../../dist/react/Button';
import { Page, Section } from '../Specimen';

/**
 * The order side of a checkout, 0.21.0, in the shape people know from Stripe
 * Checkout (kairos-plans account-setup-onboarding D3): a large price, lines,
 * ruled totals with a discount as a removable tag and tax as a line, "Total
 * due today", and what happens next. On a phone the order folds into one row
 * so the payment form is on the first screen.
 *
 * The parts format nothing: the app passes every amount already written, so
 * the currency and its formatter stay the app's.
 */
const meta = {
  title: 'Components/Checkout',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj;

function Order({ withCode }: { withCode: boolean }) {
  const [code, setCode] = useState(withCode);
  return (
    <OrderSummary
      lines={[
        { id: 'plan', label: 'Standard plan', detail: 'Monthly', amount: 'TT$50.00' },
        { id: 'seats', label: 'Extra mailboxes', detail: '2 at TT$5.00', amount: 'TT$10.00' },
      ]}
      subtotal="TT$60.00"
      discount={code ? { label: 'LAUNCH20', amount: '−TT$12.00', detail: '20% off for 3 months', onRemove: () => setCode(false) } : undefined}
      tax={{ label: 'VAT (12.5%)', amount: code ? 'TT$6.00' : 'TT$7.50' }}
      total={{ amount: code ? 'TT$54.00' : 'TT$67.50' }}
      then={code ? 'Then TT$54.00 per month for 2 months, then TT$67.50 per month, from 13 January 2027' : 'Then TT$67.50 per month from 13 January 2027'}
    />
  );
}

export const OrderAndTotals: Story = {
  render: () => (
    <Page title="An order" lede="The price, the lines, and the totals behind their rules.">
      <div className="kairos-panel kairos-pad kairos-stack kairos-stack--lg" style={{ maxWidth: 440 }}>
        <p className="kairos-body-muted">Subscribe to Standard plan</p>
        <PriceDisplay amount="TT$50.00" period="per month" />
        <Order withCode />
      </div>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The totals read in pairs, and the total is named the way Stripe names it.
    await expect(canvas.getByText('Total due today')).toBeVisible();
    await expect(canvas.getByText('TT$54.00')).toBeVisible();
    // A body face, not the monospace figure face.
    const total = canvasElement.querySelector('.kairos-order-line--total .kairos-order-amount') as HTMLElement;
    await expect(getComputedStyle(total).fontFamily).not.toMatch(/Courier/);
    // Removing the code takes the tag away and the totals follow.
    await userEvent.click(canvas.getByRole('button', { name: 'Remove LAUNCH20' }));
    await waitFor(() => expect(canvas.queryByText('LAUNCH20')).toBeNull());
    await expect(canvas.getByText('TT$67.50', { selector: '.kairos-order-line--total .kairos-order-amount' })).toBeVisible();
  },
};

/** A single plan, nothing off and no tax: one line and the total. */
export const OneLine: Story = {
  render: () => (
    <Page title="One line" lede="Nothing taken off and no tax line in the quote: no subtotal, no VAT row.">
      <div className="kairos-panel kairos-pad kairos-stack kairos-stack--lg" style={{ maxWidth: 420 }}>
        <PriceDisplay amount="TT$540.00" period="per year" note="TT$45.00 a month, billed yearly" />
        <OrderSummary
          lines={[{ label: 'Standard plan', detail: 'Yearly', amount: 'TT$540.00' }]}
          total={{ amount: 'TT$540.00' }}
          then="Then TT$540.00 per year from 13 December 2027"
        />
      </div>
    </Page>
  ),
};

/**
 * The phone's summary row. Closed, it is one line and the payment form is on
 * the first screen; open, it is the whole order.
 */
export const PhoneSummary: Story = {
  globals: { viewport: { value: 'phone390' } },
  render: () => (
    <Page title="Pay" lede="The order folds away above the form.">
      <SummaryFold title="Standard plan" amount="TT$54.00 today">
        <PriceDisplay amount="TT$50.00" period="per month" />
        <Order withCode />
      </SummaryFold>
      <Section title="Payment">
        <Button variant="primary" className="kairos-block">
          Pay TT$54.00
        </Button>
      </Section>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fold = canvasElement.querySelector('details.kairos-summary-fold') as HTMLDetailsElement;
    await expect(fold.open).toBe(false);
    // Pay is on the first screen.
    const pay = canvas.getByRole('button', { name: 'Pay TT$54.00' });
    await expect(pay.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
    await userEvent.click(canvasElement.querySelector('.kairos-summary-fold-row') as HTMLElement);
    await expect(fold.open).toBe(true);
    // Waited for: since 0.23.0 the body fades in, and starts at opacity 0.
    await waitFor(() => expect(canvas.getByText('Total due today')).toBeVisible());
  },
};
