import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { formatMinor, formatMoney, formatSourceMoney } from '../../dist/format/money';
import { formatDate, formatDateAtTime, formatDateRange, formatDateTime, formatTime } from '../../dist/format/dates';
import { Page, Section } from '../Specimen';

/**
 * How money and dates are written, 0.25.0. Each row is a call and the text it
 * prints. The play function checks the text in the browser, where
 * `tests/format.test.mjs` checks the same calls on a server.
 */
const meta = { title: 'Foundations/Money and dates' } satisfies Meta;

export default meta;
type Story = StoryObj;

type Row = { call: string; printed: string | null; expected: string };

const CODE = { style: 'code' } as const;

const MONEY: Row[] = [
  { call: 'formatMoney(1234.5)', printed: formatMoney(1234.5), expected: 'TT$1,234.50' },
  { call: "formatMoney(1234.5, 'USD')", printed: formatMoney(1234.5, 'USD'), expected: 'US$1,234.50' },
  { call: 'formatMinor(-123450)', printed: formatMinor(-123450), expected: '\u2212TT$1,234.50' },
  { call: "formatMoney(0.005, 'TTD', { unitPrice: true })", printed: formatMoney(0.005, 'TTD', { unitPrice: true }), expected: 'TT$0.005' },
  { call: "formatMoney(1234, 'JPY')", printed: formatMoney(1234, 'JPY'), expected: 'JP¥1,234' },
  { call: "formatMoney(1234.5, 'KWD')", printed: formatMoney(1234.5, 'KWD'), expected: 'KWD\u00a01,234.500' },
  { call: "formatSourceMoney('1.000001')", printed: formatSourceMoney('1.000001'), expected: 'TT$1.000001' },
];

const CODES: Row[] = [
  { call: "formatMoney(1234.5, 'TTD', { style: 'code' })", printed: formatMoney(1234.5, 'TTD', CODE), expected: 'TTD\u00a01,234.50' },
  { call: "formatMoney(-1234.5, 'USD', { style: 'code' })", printed: formatMoney(-1234.5, 'USD', CODE), expected: '-USD\u00a01,234.50' },
];

const DATES: Row[] = [
  { call: "formatDate('2026-12-03')", printed: formatDate('2026-12-03'), expected: '3 Dec 2026' },
  { call: "formatDateTime('2026-12-03T18:58:00Z')", printed: formatDateTime('2026-12-03T18:58:00Z'), expected: '3 Dec 2026, 2:58 pm' },
  { call: "formatDateAtTime('2026-11-26T03:00:00Z')", printed: formatDateAtTime('2026-11-26T03:00:00Z'), expected: '25 Nov 2026 at 11:00 pm' },
  { call: "formatTime('2026-12-03T18:58:00Z')", printed: formatTime('2026-12-03T18:58:00Z'), expected: '2:58 pm' },
  { call: "formatDateRange('2026-12-29', '2027-01-05')", printed: formatDateRange('2026-12-29', '2027-01-05'), expected: '29 Dec 2026 – 5 Jan 2027' },
];

function Rows({ rows }: { rows: Row[] }) {
  return (
    <dl className="kairos-stack kairos-stack--md">
      {rows.map((row) => (
        <div key={row.call}>
          <dt className="kairos-body-muted">{row.call}</dt>
          <dd className="kairos-figure kairos-flush" data-call={row.call}>{row.printed}</dd>
        </div>
      ))}
    </dl>
  );
}

export const MoneyAndDates: Story = {
  render: () => (
    <Page title="Money and dates" lede="One way to write an amount and one way to write a date, in every app.">
      <Section title="Money a person reads"><Rows rows={MONEY} /></Section>
      <Section title="Exports, and tables that mix currencies"><Rows rows={CODES} /></Section>
      <Section title="Dates"><Rows rows={DATES} /></Section>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const cells = [...canvasElement.querySelectorAll<HTMLElement>('[data-call]')];
    for (const row of [...MONEY, ...CODES, ...DATES]) {
      await expect(cells.find((cell) => cell.dataset.call === row.call)?.textContent).toBe(row.expected);
    }
  },
};
