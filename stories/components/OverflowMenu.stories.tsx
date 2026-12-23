import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import OverflowMenu from '../../dist/react/OverflowMenu';
import Button from '../../dist/react/Button';
import { Page, Section } from '../Specimen';

/**
 * The menu had no story of its own. It rendered only inside `DataTable`, so
 * three of its four item shapes — a link, an external link, and an item the
 * call site disabled — were never rendered by anything, and the rebuild on
 * Radix had nothing to be checked against. `context="header"` was in the same
 * position.
 */
const meta = {
  title: 'Components/OverflowMenu',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const Items: Story = {
  render: () => (
    <Page
      title="Overflow menu"
      lede="Everything a record can do except open it. The trigger names the record, so six identical buttons down a table are still six distinct controls to a screen reader."
    >
      <Section
        title="Item shapes"
        lede="An action, a link, a link that leaves the app, an item the call site disabled, and a destructive action behind its rule. The disabled one renders unavailable rather than vanishing, and a disabled link renders without its href, because there is no disabled attribute on a link."
      >
        <div className="kairos-panel kairos-pad kairos-action-row">
          <span className="kairos-muted">INV-2026-0184</span>
          <OverflowMenu
            label="INV-2026-0184"
            items={[
              { label: 'Record payment', onSelect: () => {} },
              { label: 'Open in Paykit', href: '#paykit' },
              { label: 'View in bank portal', href: 'https://example.com', external: true },
              { label: 'Duplicate', onSelect: () => {}, disabled: true },
              { label: 'Delete', destructive: true, onSelect: () => {} },
            ]}
          />
        </div>
      </Section>

      <Section
        title="Beside a page action"
        lede="The header context gives the trigger the same border weight and radius as the button next to it, so the pair reads as one control group rather than a button and a leftover."
      >
        <div className="kairos-panel kairos-pad kairos-action-row">
          <Button variant="primary">New invoice</Button>
          <OverflowMenu
            context="header"
            label="invoices"
            items={[
              { label: 'Import from CSV', onSelect: () => {} },
              { label: 'Export this list', onSelect: () => {} },
              { label: 'Delete all drafts', destructive: true, onSelect: () => {} },
            ]}
          />
        </div>
      </Section>

      <Section
        title="Nothing available"
        lede="Every item disabled makes the trigger itself unavailable, with the same two signals a disabled button and a disabled field take. Opening a menu in which nothing can be chosen is not an answer, and it is also the one arrangement Radix will not open with a mouse."
      >
        <div className="kairos-panel kairos-pad kairos-action-row">
          <span className="kairos-muted">INV-2026-0185</span>
          <OverflowMenu
            label="INV-2026-0185"
            items={[
              { label: 'Record payment', onSelect: () => {}, disabled: true },
              { label: 'Open in Paykit', href: '#paykit', disabled: true },
              { label: 'Delete', destructive: true, onSelect: () => {}, disabled: true },
            ]}
          />
        </div>
      </Section>

      <Section
        title="Nothing at all"
        lede="No items is the one case that renders nothing. A trigger that opens an empty menu is a dead control, and the space below is the whole story."
      >
        <div className="kairos-panel kairos-pad">
          <OverflowMenu label="INV-2026-0186" items={[]} />
        </div>
      </Section>

    </Page>
  ),
};

/**
 * The help footer (0.20.0). Paykit's invoice menu ended with "What do these
 * do?" drawn like every other item, and the owner found it read as one more
 * action while doing something quite different (2026-12-01).
 */
export const HelpFooter: Story = {
  render: () => (
    <Page
      title="Help footer"
      lede="One item may explain the menu instead of acting on the record. It sits last, below its own rule and after any destructive item, in smaller muted text after an ⓘ."
    >
      <Section
        title="An issued invoice"
        lede="Routine actions, then the help footer. Nothing here is destructive, so the footer's rule is the only one."
      >
        <div className="kairos-panel kairos-pad kairos-action-row">
          <span className="kairos-muted">INV-2026-0187</span>
          <OverflowMenu
            label="INV-2026-0187"
            items={[
              { label: 'What do these do?', help: true, href: '#help' },
              { label: 'Resend invoice', onSelect: () => {} },
              { label: 'Fix this invoice…', onSelect: () => {} },
              { label: 'Download PDF', onSelect: () => {} },
            ]}
          />
        </div>
      </Section>

      <Section
        title="A draft, with a destructive item"
        lede="The footer still comes last, after the destructive item and behind a rule of its own, so the two never share a group."
      >
        <div className="kairos-panel kairos-pad kairos-action-row">
          <span className="kairos-muted">Draft invoice</span>
          <OverflowMenu
            label="the draft invoice"
            items={[
              { label: 'Edit invoice', href: '#edit' },
              { label: 'What do these do?', help: true, onSelect: () => {} },
              { label: 'Delete draft', destructive: true, onSelect: () => {} },
              { label: 'Mark invoice as open (don’t email)', onSelect: () => {} },
            ]}
          />
        </div>
      </Section>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Given first in the list, drawn last: the call site does not have to
    // order it.
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for INV-2026-0187' }));
    let items = await screen.findAllByRole('menuitem');
    await expect(items.map((item) => item.textContent)).toEqual([
      'Resend invoice',
      'Fix this invoice…',
      'Download PDF',
      'What do these do?',
    ]);
    let help = items[items.length - 1];
    await expect(help).toHaveClass('kairos-overflow-item--help');
    await expect(help).toHaveClass('kairos-overflow-item--divided');
    await expect(help).toHaveAccessibleName('What do these do?');
    await expect(help.querySelector('svg.kairos-overflow-item-glyph')).not.toBeNull();
    await expect(getComputedStyle(help).color).not.toBe(getComputedStyle(items[0]).color);
    await userEvent.keyboard('{Escape}');
    // Since 0.23.0 a menu fades out, and its items are on the page until it has.
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());

    // After the destructive item, each behind its own rule.
    await userEvent.click(canvas.getByRole('button', { name: 'Actions for the draft invoice' }));
    items = await screen.findAllByRole('menuitem');
    await expect(items.map((item) => item.textContent)).toEqual([
      'Edit invoice',
      'Mark invoice as open (don’t email)',
      'Delete draft',
      'What do these do?',
    ]);
    help = items[3];
    await expect(items[2]).toHaveClass('kairos-overflow-item--destructive');
    await expect(items[2]).toHaveClass('kairos-overflow-item--divided');
    await expect(help).toHaveClass('kairos-overflow-item--help');
    await expect(help).not.toHaveClass('kairos-overflow-item--destructive');
    await expect(help).toHaveClass('kairos-overflow-item--divided');
    await userEvent.keyboard('{Escape}');
  },
};
