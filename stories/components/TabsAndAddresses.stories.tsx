import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect } from 'storybook/test';
import Banner from '../../dist/react/Banner';
import Address, { withAddresses } from '../../dist/react/Address';
import Segmented from '../../dist/react/Segmented';
import { segmentStyle } from '../../dist/react/segments';
import { Page, Section } from '../Specimen';

const meta = { title: 'Components/Tabs and addresses' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const SETS = [
  ['Day', 'Week', 'Month'],
  ['Nobody', 'Chosen businesses', 'Everyone'],
  ['In 7 days', 'In 14 days', 'In 30 days', 'In 60 days', 'Choose a date'],
  ['Wam', 'MMMMM', 'WWWWWWWW', 'iii'],
];
const COUNTED: Array<[string, number]> = [['All', 1280], ['Bills to pay', 24], ['Recurring', 312]];

function Tabs({ label, options }: { label: string; options: string[] }) {
  const [value, setValue] = useState(options[0]!);
  return <Segmented label={label} options={options.map((one) => ({ value: one, label: one }))} value={value} onChange={setValue} />;
}

/** Every option is one width, in any room. A row that can't hold them becomes even rows, and no word is cut. */
export const EqualWidths: Story = {
  render: () => (
    <Page title="Tabs">
      {[620, 356, 288, 200].map((width) => (
        <Section key={width} title={`${width}px`}>
          <div style={{ width }}>
            {SETS.map((options) => <Tabs key={options.join()} label={`${options[0]}, ${width}px`} options={options} />)}
            <nav className="kairos-segmented" aria-label={`Bills, ${width}px`} style={segmentStyle(COUNTED)}>
              {COUNTED.map(([label, count]) => (
                <a key={label} href="#top" className="kairos-segmented-link">{label}<span className="kairos-segmented-link-count">{count}</span></a>
              ))}
            </nav>
          </div>
        </Section>
      ))}
    </Page>
  ),
  play: async ({ canvasElement }) => {
    for (const group of canvasElement.querySelectorAll('.kairos-segmented')) {
      const options = [...group.children];
      const widths = options.map((option) => option.getBoundingClientRect().width);
      await expect(Math.max(...widths) - Math.min(...widths), group.getAttribute('aria-label')!).toBeLessThan(0.5);
      await expect(group.scrollWidth, 'nothing runs out of the control').toBeLessThanOrEqual(group.clientWidth + 1);
      for (const option of options) await expect(option.scrollWidth, option.textContent!).toBeLessThanOrEqual(option.clientWidth + 1);
    }
  },
};

const LONG = 'accounts.receivable.trinidad@breadfruit-mail.caribbean-holdings.example.com';

/** One line when it fits, then a break after the @, then after a dot. */
export const Addresses: Story = {
  render: () => (
    <Page title="Addresses">
      {[420, 240, 160].map((width) => (
        <Section key={width} title={`${width}px`}>
          <div style={{ width }} className="kairos-stack">
            <p className="kairos-body"><Address>nadia.ali.k@breadfruitandsons.com</Address></p>
            <p className="kairos-body"><Address>{LONG}</Address></p>
            <p className="kairos-body">{withAddresses('The invitation goes to ana@breadfruit-mail.test. They have a week.')}</p>
            <Banner tone="success">{`We emailed the invitation to ${LONG}. They have a week.`}</Banner>
            <p className="kairos-body" data-facts>{withAddresses(`Caribbean Holdings Trinidad · Owner · ${LONG}`)}</p>
            <p className="kairos-body"><a href="mailto:ana@kairos.tt"><Address>ana@kairos.tt</Address></a></p>
          </div>
        </Section>
      ))}
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const [first, second] = canvasElement.querySelectorAll('.kairos-address');
    await expect(first!.getBoundingClientRect().height, 'one line where it fits').toBeLessThan(30);
    await expect(second!.textContent).toBe(LONG);
    for (const piece of canvasElement.querySelectorAll('.kairos-address-half > span:not(.kairos-address-long)')) {
      const lines = new Set([...piece.getClientRects()].map((box) => Math.round(box.top)));
      await expect(lines.size, `"${piece.textContent}" is whole`).toBe(1);
    }
    for (const address of canvasElement.querySelectorAll('.kairos-address')) {
      const room = address.closest('.kairos-stack')!.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(address);
      await expect(range.getBoundingClientRect().right).toBeLessThanOrEqual(room.right + 1);
    }
    // At any width: the dot between two facts never starts a line.
    const facts = canvasElement.querySelector<HTMLElement>('[data-facts]')!;
    const words = facts.querySelector('span')!.firstChild!;
    const at = words.textContent!.lastIndexOf('·');
    const top = (from: number) => {
      const range = document.createRange();
      range.setStart(words, from);
      range.setEnd(words, from + 1);
      return Math.round(range.getBoundingClientRect().top);
    };
    for (let width = 120; width <= 420; width += 1) {
      facts.style.width = `${width}px`;
      if (top(at) !== top(at - 2)) throw new Error(`the dot is alone on a line at ${width}px`);
    }
    facts.style.width = '';
    const link = canvasElement.querySelector('a .kairos-address-half')!;
    await expect(getComputedStyle(link).textDecorationLine, 'the underline reaches the address').toBe('underline');
  },
};
