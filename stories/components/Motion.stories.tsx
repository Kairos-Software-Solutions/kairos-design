import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import AccountMenu from '../../dist/react/AccountMenu';
import Button from '../../dist/react/Button';
import Dialog from '../../dist/react/Dialog';
import DisclosureSection from '../../dist/react/DisclosureSection';
import OverflowMenu from '../../dist/react/OverflowMenu';
import Popover from '../../dist/react/Popover';
import Segmented from '../../dist/react/Segmented';
import Select, { type SelectOption } from '../../dist/react/Select';
import Tooltip from '../../dist/react/Tooltip';
import { Page, Section } from '../Specimen';

/**
 * Motion is one rule, 0.23.0.
 *
 * A dialog settled in while the menu beside it snapped open, and a button
 * eased its hover while a filter chip snapped. The stylesheet half of the rule
 * is checked by `tests/motion.test.mjs`; what only a browser can say is that
 * the arrival plays, that Radix keeps the node while the exit plays, and that
 * it is our content element moving rather than the wrapper Radix positions.
 */
const meta = {
  title: 'Components/Motion',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const PARISHES: SelectOption[] = [
  'Arima', 'Chaguanas', 'Couva', 'Diego Martin', 'Mayaro', 'Penal', 'Point Fortin', 'Port of Spain',
  'Princes Town', 'San Fernando', 'Sangre Grande', 'Siparia',
].map((label) => ({ value: label.toLowerCase().replace(/ /g, '-'), label }));

/** The names of the keyframes an element is playing right now. */
const playing = (element: Element) =>
  element
    .getAnimations()
    .filter((a): a is CSSAnimation => a instanceof CSSAnimation && a.playState === 'running')
    .map((a) => a.animationName);

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Opening {
  /** The class on Radix's content element. */
  className: string;
  open: () => Promise<unknown>;
  close: () => Promise<unknown>;
  /** The keyframes it arrives on. */
  arrives: string;
}

/**
 * Records every animation that starts on the class while `run` runs, with the
 * node's state at that moment. The listener sees a start however long the
 * machine takes to get back to the test; reading `getAnimations()` after an
 * `await` would race a 120ms exit.
 */
async function opensAndCloses({ className, open, close, arrives }: Opening) {
  const starts: { name: string; state: string | null; inDocument: boolean; running: boolean; onWrapper: boolean }[] = [];
  const record = (event: AnimationEvent) => {
    const node = event.target as HTMLElement;
    if (!node.classList.contains(className)) return;
    starts.push({
      name: event.animationName,
      state: node.getAttribute('data-state'),
      inDocument: node.isConnected,
      running: playing(node).includes(event.animationName),
      onWrapper: node.hasAttribute('data-radix-popper-content-wrapper'),
    });
  };
  document.addEventListener('animationstart', record);
  const find = () => document.querySelector(`.${className}`);

  try {
    await open();
    await waitFor(() => expect(starts).toHaveLength(1));
    await expect(starts[0].name).toBe(arrives);
    await expect(starts[0].state).toMatch(/open$/);
    await expect(starts[0].running).toBe(true);
    await expect(starts[0].onWrapper).toBe(false);
    // Let it land, so what closes is an open one and not one still arriving.
    await waitFor(() => expect(playing(find() as Element)).toHaveLength(0));

    await close();
    await waitFor(() => expect(starts).toHaveLength(2));
    await expect(starts[1].name).toBe('kairos-fade-out');
    await expect(starts[1].state).toBe('closed');
    await expect(starts[1].inDocument).toBe(true);
    await expect(starts[1].running).toBe(true);
    // And then it goes: an exit nobody ends is a menu that never closes.
    await waitFor(() => expect(find()).toBeNull());
  } finally {
    document.removeEventListener('animationstart', record);
  }
}

export const OpensAndCloses: Story = {
  render: function OpensAndClosesStory() {
    const [parish, setParish] = useState<string | undefined>('arima');
    return (
      <Page
        title="What opens beside its trigger"
        lede="A menu, a list and a popover fade in and settle 8px away from what opened them, and fade out. A tooltip only fades. Radix keeps each on the page until its exit has played."
      >
        <Section title="All five" lede="Open and close each one. The account menu opens upwards, so it settles upwards.">
          <div className="kairos-panel kairos-pad kairos-action-row" style={{ marginTop: 160 }}>
            <OverflowMenu label="INV-2026-0184" items={[{ label: 'Record payment', onSelect: () => {} }, { label: 'Download PDF', onSelect: () => {} }]} />
            <Popover label="About this figure" trigger={<Button>What is this?</Button>}>
              <p className="kairos-body-muted">What customers owe you today.</p>
            </Popover>
            <Tooltip content="Last checked 4 minutes ago." delay={0}>
              <Button>Refresh</Button>
            </Tooltip>
          </div>
          <div style={{ maxWidth: 260 }}>
            <Select label="Town" value={parish} onValueChange={setParish} options={PARISHES} />
          </div>
          <div style={{ maxWidth: 260 }}>
            <AccountMenu name="Anisa Mohammed" email="anisa@example.com" accountHref="#account" signOut={{ onSelect: () => {} }} />
          </div>
        </Section>
      </Page>
    );
  },
  play: async ({ canvasElement }) => {
    if (reduced()) return;
    const canvas = within(canvasElement);
    const escape = () => userEvent.keyboard('{Escape}');

    await opensAndCloses({
      className: 'kairos-overflow-menu',
      open: () => userEvent.click(canvas.getByRole('button', { name: 'Actions for INV-2026-0184' })),
      close: escape,
      arrives: 'kairos-open-from-trigger',
    });
    await opensAndCloses({
      className: 'kairos-account-menu',
      open: () => userEvent.click(canvas.getByRole('button', { name: 'Account: Anisa Mohammed' })),
      close: escape,
      arrives: 'kairos-open-from-trigger',
    });
    await opensAndCloses({
      className: 'kairos-popover',
      open: () => userEvent.click(canvas.getByRole('button', { name: 'What is this?' })),
      close: escape,
      arrives: 'kairos-open-from-trigger',
    });
    await opensAndCloses({
      className: 'kairos-combobox-menu',
      open: () => userEvent.click(canvas.getByRole('combobox', { name: 'Town' })),
      close: escape,
      arrives: 'kairos-open-from-trigger',
    });
    await opensAndCloses({
      className: 'kairos-tooltip',
      open: () => userEvent.hover(canvas.getByRole('button', { name: 'Refresh' })),
      close: escape,
      arrives: 'kairos-fade-in',
    });
  },
};

/** How far the content sits from its resting place on the first frame of its arrival. */
async function firstFrame(className: string, open: () => Promise<unknown>) {
  let from: { x: number; y: number; side: string | null } | undefined;
  const read = (event: AnimationEvent) => {
    const node = event.target as HTMLElement;
    if (!node.classList.contains(className) || from) return;
    const [animation] = node.getAnimations().filter((a) => a instanceof CSSAnimation);
    animation.pause();
    animation.currentTime = 0;
    const { e, f } = new DOMMatrix(getComputedStyle(node).transform);
    from = { x: e, y: f, side: node.getAttribute('data-side') };
    animation.play();
  };
  document.addEventListener('animationstart', read);
  await open();
  await waitFor(() => expect(from).toBeDefined());
  document.removeEventListener('animationstart', read);
  return from as { x: number; y: number; side: string | null };
}

const SIDES = ['top', 'right', 'bottom', 'left'] as const;

export const SettlesAwayFromItsTrigger: Story = {
  render: () => (
    <Page title="Away from the trigger" lede="Each starts 8px nearer the button and settles outwards, whichever side it opens on.">
      <div className="kairos-panel" style={{ display: 'flex', flexWrap: 'wrap', gap: 200, padding: '120px 260px' }}>
        {SIDES.map((side) => (
          <Popover key={side} side={side} align="center" label={`Opens ${side}`} trigger={<Button>{side}</Button>}>
            <span>On the {side}</span>
          </Popover>
        ))}
      </div>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    if (reduced()) return;
    const canvas = within(canvasElement);
    // By the side Radix chose, which on a narrow screen is not always the one asked for.
    const away: Record<string, [number, number]> = { top: [0, 8], bottom: [0, -8], left: [8, 0], right: [-8, 0] };
    const seen = new Set<string>();
    for (const side of SIDES) {
      const from = await firstFrame('kairos-popover', () => userEvent.click(canvas.getByRole('button', { name: side })));
      await expect([from.x, from.y]).toEqual(away[from.side as string]);
      seen.add(from.side as string);
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(document.querySelector('.kairos-popover')).toBeNull());
    }
    if (window.innerWidth >= 1000) await expect(seen.size).toBe(4);
  },
};

/**
 * A menu item that opens a dialog, now that the menu is still leaving when the
 * dialog arrives. The menu gives focus back to its trigger as it unmounts, and
 * the dialog has to keep it.
 */
export const DialogFromAMenu: Story = {
  render: function DialogFromAMenuStory() {
    const [open, setOpen] = useState(false);
    const [presses, setPresses] = useState(0);
    return (
      <Page title="A dialog from a menu" lede="The menu fades out as the dialog arrives, and focus stays in the dialog.">
        <div className="kairos-panel kairos-pad kairos-action-row">
          <OverflowMenu
            label="INV-2026-0190"
            items={[
              {
                label: 'Change due date',
                onSelect: () => {
                  setPresses((n) => n + 1);
                  setOpen(true);
                },
              },
            ]}
          />
          <span data-testid="presses">{presses}</span>
        </div>
        <Dialog open={open} onClose={() => setOpen(false)} title="Change due date">
          <Button onClick={() => setOpen(false)}>Keep it</Button>
        </Dialog>
      </Page>
    );
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions for INV-2026-0190' }));
    const item = await screen.findByRole('menuitem', { name: 'Change due date' });
    const menu = item.closest('.kairos-overflow-menu') as HTMLElement;
    await userEvent.click(item);
    // The second press of a double press lands on a menu that is leaving.
    if (menu.isConnected && menu.dataset.state === 'closed') await expect(getComputedStyle(menu).pointerEvents).toBe('none');
    const dialog = await screen.findByRole('dialog', { name: 'Change due date' });
    await waitFor(() => expect(menu.isConnected).toBe(false));
    // One turn for the menu's focus return, which runs on a timer after it unmounts.
    await new Promise((resolve) => setTimeout(resolve, 50));
    await expect(dialog.contains(document.activeElement)).toBe(true);
    await expect(within(canvasElement).getByTestId('presses')).toHaveTextContent('1');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  },
};

/**
 * A press on a popover's trigger while it is still leaving opens it again. The
 * node is the old one until its exit ends, so this is the press that could be
 * lost. (On a menu it is: see "Motion made one rule, 0.23.0" in decisions.md.)
 */
export const PressedAgainWhileLeaving: Story = {
  render: () => (
    <Page title="Pressed again" lede="Close it and press the button again before it has gone. It comes back.">
      <div className="kairos-panel kairos-pad kairos-action-row">
        <Popover label="About this figure" trigger={<Button>What is this?</Button>}>
          <p className="kairos-body-muted">What customers owe you today.</p>
        </Popover>
      </div>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    if (reduced()) return;
    const trigger = within(canvasElement).getByRole('button', { name: 'What is this?' });
    const find = () => document.querySelector<HTMLElement>('.kairos-popover');
    await userEvent.click(trigger);
    await waitFor(() => expect(find()?.dataset.state).toBe('open'));
    await waitFor(() => expect(playing(find() as Element)).toHaveLength(0));

    // Held on its first frame, so the press lands during the exit however slow the machine is.
    const hold = (event: AnimationEvent) => {
      if (event.animationName === 'kairos-fade-out') (event.target as HTMLElement).getAnimations().forEach((a) => a.pause());
    };
    document.addEventListener('animationstart', hold);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(find()?.getAnimations().some((a) => a.playState === 'paused')).toBe(true));
    document.removeEventListener('animationstart', hold);
    await expect(find()?.dataset.state).toBe('closed');

    await userEvent.click(trigger);
    await waitFor(() => expect(find()?.dataset.state).toBe('open'));
    // It stays, at full strength, and is not taken away by the exit it interrupted.
    await waitFor(() => expect(playing(find() as Element)).toHaveLength(0));
    await expect(getComputedStyle(find() as Element).opacity).toBe('1');
    await expect(getComputedStyle(find() as Element).pointerEvents).not.toBe('none');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(find()).toBeNull());
  },
};

export const StateChangesEase: Story = {
  render: function StateChangesEaseStory() {
    const [filter, setFilter] = useState<'all' | 'unpaid' | 'paid'>('all');
    const [selected, setSelected] = useState(false);
    return (
      <Page title="State changes ease" lede="A control eases into being hovered, current, selected or pressed. A section opens under its row.">
        <Section title="A filter" lede="The amber moves over 200ms, as a button's hover does.">
          <Segmented
            label="Filter invoices"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'unpaid', label: 'Unpaid' },
              { value: 'paid', label: 'Paid' },
            ]}
          />
        </Section>
        <Section title="A row" lede="The cells ease their fill, on selection as on hover.">
          <table className="kairos-table">
            <tbody>
              <tr aria-selected={selected}>
                <td>INV-2026-0184</td>
                <td>
                  <Button onClick={() => setSelected(true)}>Select the row</Button>
                </td>
              </tr>
            </tbody>
          </table>
        </Section>
        <DisclosureSection heading="Payments" summary="None yet">
          <p>Nothing has been paid on this invoice.</p>
        </DisclosureSection>
      </Page>
    );
  },
  play: async ({ canvasElement }) => {
    if (reduced()) return;
    const canvas = within(canvasElement);
    const easing: string[] = [];
    const record = (event: TransitionEvent) => {
      const node = event.target as HTMLElement;
      easing.push(`${node.className || node.tagName.toLowerCase()} ${event.propertyName}`);
    };
    const opened: string[] = [];
    const open = (event: AnimationEvent) => opened.push(`${(event.target as HTMLElement).className} ${event.animationName}`);
    document.addEventListener('transitionrun', record);
    document.addEventListener('animationstart', open);

    await userEvent.click(canvas.getByRole('button', { name: 'Unpaid' }));
    await waitFor(() => expect(easing).toContain('kairos-segmented-option background-color'));
    await expect(easing).toContain('kairos-segmented-option color');

    await userEvent.click(canvas.getByRole('button', { name: 'Select the row' }));
    await waitFor(() => expect(easing).toContain('td background-color'));

    await userEvent.click(canvas.getByText('Payments'));
    await waitFor(() => expect(opened).toContain('kairos-disclosure-body disclose'));
    await expect(easing.some((line) => line.endsWith(' transform'))).toBe(true);

    document.removeEventListener('transitionrun', record);
    document.removeEventListener('animationstart', open);
    // Settled, so the colours axe reads next are the ones that stay.
    await waitFor(() => expect(document.getAnimations().filter((a) => a.playState === 'running')).toHaveLength(0));
  },
};
