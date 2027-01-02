import { type ReactNode, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import Button from '../../dist/react/Button';
import ConfirmDialog from '../../dist/react/ConfirmDialog';
import Dialog from '../../dist/react/Dialog';
import InputField, { Field } from '../../dist/react/Field';
import KairosMenu from '../../dist/react/KairosMenu';
import { OpenCloseMotion } from '../../dist/react';
import OverflowMenu from '../../dist/react/OverflowMenu';
import Select from '../../dist/react/Select';
import Sheet from '../../dist/react/Sheet';
import { Page } from '../Specimen';

/**
 * What a pop-up is on a phone, 0.31.0: a sheet that follows the finger.
 *
 * The touches are made by hand, because a browser test has no finger. They
 * reach the sheet as real ones do; what they can't do is scroll, so a list's
 * place is set rather than dragged.
 */
const meta = {
  title: 'Components/Bottom sheet',
  parameters: { layout: 'padded' },
  globals: { viewport: { value: 'phone390' } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** At rest: the sheet waits below the edge for a frame before it moves. */
const still = (sheet: Element) =>
  waitFor(() => {
    expect(sheet).not.toHaveAttribute('data-starting-style');
    expect(sheet.getAnimations().filter((each) => each.playState === 'running')).toHaveLength(0);
  });
const top = (sheet: Element) => Math.round(sheet.getBoundingClientRect().top);

/** A finger put down at `y`, moved by `by`, held so that it is not a flick, and lifted. */
async function drag(sheet: Element, y: number, by: number) {
  const x = window.innerWidth / 2;
  const target = document.elementFromPoint(x, y) ?? sheet;
  const send = (type: string, at: number) => {
    const touch = new Touch({ identifier: 1, target, clientX: x, clientY: at });
    const touches = type === 'touchend' ? [] : [touch];
    target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, composed: true, touches, targetTouches: touches, changedTouches: [touch] }));
  };
  send('touchstart', y);
  for (let step = 1; step <= 12; step += 1) {
    await wait(16);
    send('touchmove', y + (by * step) / 12);
  }
  await wait(120);
  send('touchmove', y + by);
  const moved = top(sheet);
  send('touchend', y + by);
  await wait(50);
  if (sheet.isConnected) await still(sheet);
  return moved;
}

/**
 * A phone's keyboard. It covers the page and leaves the page's size alone, so only `visualViewport` knows; or, where the app asks for
 * it, as every Kairos app does, it makes the page shorter (`shortens`).
 */
function withKeyboard(shortens = false) {
  const real = window.visualViewport;
  const page = window.innerHeight;
  const height = Object.getOwnPropertyDescriptor(window, 'innerHeight')!;
  const state = { covered: 0 };
  const stand = Object.defineProperties(new EventTarget(), {
    scale: { value: 1 },
    offsetTop: { value: 0 },
    height: { get: () => page - state.covered },
  });
  if (shortens) Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => page - state.covered });
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: stand });
  return {
    cover(px: number) {
      state.covered = px;
      stand.dispatchEvent(new Event('resize'));
    },
    restore() {
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: real });
      Object.defineProperty(window, 'innerHeight', height);
    },
  };
}

const FIELDS = ['Registered name', 'Short name', 'Tax number', 'Address line 1', 'Address line 2', 'Contact email', 'Contact phone', 'Website', 'Notes'];
const TOWNS = ['Arima', 'Arouca', 'Chaguanas', 'Couva', 'Diego Martin', 'Maraval', 'Penal', 'Point Fortin', 'Port of Spain', 'San Fernando', 'Scarborough', 'Siparia'].map((town) => ({ value: town, label: town }));

/** A long form. The sheet asks before it closes half filled; with `inside`, the form asks for itself, in a question of its own. */
function LongForm({ inside = false, cursor = false, extra }: { inside?: boolean; cursor?: boolean; extra?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [asking, setAsking] = useState(false);
  const [town, setTown] = useState('Arima');
  const close = () => (inside && typed ? setAsking(true) : setOpen(false));
  const question = (
    <ConfirmDialog
      open={asking}
      title="Discard what you’ve entered?"
      message="It hasn’t been saved."
      confirmLabel="Discard"
      cancelLabel="Keep editing"
      onClose={() => setAsking(false)}
      onConfirm={() => {
        setAsking(false);
        setTyped(false);
        setOpen(false);
      }}
    />
  );
  return (
    <Page title="A long form on a phone" lede="Drag it down to close it, or up to fill the screen.">
      <OpenCloseMotion />
      <div>
        <Button variant="primary" onClick={() => setOpen(true)}>Change details</Button>
      </div>
      <Sheet open={open} onClose={close} title="Business details" description="As they appear on your invoices." unsaved={inside ? false : undefined}>
        <form className="kairos-form-stack" onInput={() => setTyped(true)} onSubmit={(event) => event.preventDefault()}>
          {FIELDS.map((label, index) => <InputField key={label} label={label} name={label} autoFocus={cursor && index === 1} />)}
          <Field label="Town">{({ id }) => <Select id={id} label="Town" value={town} onValueChange={setTown} options={TOWNS} />}</Field>
          <div className="kairos-dialog-actions">
            <Button onClick={close}>Cancel</Button>
            <Button variant="primary" type="submit">Save details</Button>
          </div>
        </form>
        {inside ? question : null}
      </Sheet>
      {extra}
    </Page>
  );
}

async function openForm(canvasElement: HTMLElement) {
  const opener = within(canvasElement).getByRole('button', { name: 'Change details' });
  await userEvent.click(opener);
  const sheet = await screen.findByRole('dialog', { name: 'Business details' });
  await wait(50);
  await still(sheet);
  return { opener, sheet };
}

export const Dragged: Story = {
  render: () => <LongForm />,
  play: async ({ canvasElement }) => {
    const { opener, sheet } = await openForm(canvasElement);
    const save = within(sheet).getByRole('button', { name: 'Save details' });
    const saved = () => Math.round(save.getBoundingClientRect().bottom);
    await expect(top(sheet)).toBe(48);
    await expect(saved()).toBeLessThanOrEqual(window.innerHeight);

    // It follows the finger, and a short pull springs back.
    await expect(await drag(sheet, 60, 80)).toBeGreaterThan(100);
    await expect(top(sheet)).toBe(48);

    // A list that is part way down scrolls; the sheet stays.
    const body = sheet.querySelector('.kairos-dialog-body')!;
    body.scrollTop = 200;
    await expect(await drag(sheet, 400, 120)).toBe(48);
    body.scrollTop = 0;
    await expect(await drag(sheet, 400, 120)).toBeGreaterThan(100);

    // Up to full height, with Save still on screen, and back.
    await drag(sheet, 60, -50);
    await waitFor(() => expect(top(sheet)).toBe(0));
    await expect(saved()).toBeLessThanOrEqual(window.innerHeight);
    const bar = within(sheet).getByRole('button', { name: 'Full height' });
    await expect(bar).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(bar);
    await waitFor(() => expect(top(sheet)).toBe(48));

    await drag(sheet, 60, 600);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(opener).toHaveFocus());
  },
};

export const ShortOne: Story = {
  render: function ShortOneStory() {
    const [open, setOpen] = useState(false);
    return (
      <Page title="A short sheet" lede="It closes by a drag and has one height.">
        <div><Button onClick={() => setOpen(true)}>Change quota</Button></div>
        <Dialog open={open} onClose={() => setOpen(false)} title="Change quota">
          <InputField label="Quota in GB" name="quota" defaultValue="10" />
        </Dialog>
      </Page>
    );
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Change quota' }));
    const sheet = await screen.findByRole('dialog', { name: 'Change quota' });
    await wait(50);
    await still(sheet);
    const rest = top(sheet);
    await expect(rest).toBeGreaterThan(300);
    await expect(within(sheet).queryByRole('button', { name: 'Full height' })).toBeNull();
    await expect(rest - (await drag(sheet, rest + 10, -200))).toBeLessThan(30);
    await expect(top(sheet)).toBe(rest);
    await drag(sheet, rest + 10, 200);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  },
};

/** The keyboard takes half the screen. The fields get what is left, and the buttons wait at the end of the form. */
const types = (shortens: boolean): NonNullable<Story['play']> => async ({ canvasElement }) => {
  const page = window.innerHeight;
  const keyboard = withKeyboard(shortens);
  try {
    const { sheet } = await openForm(canvasElement);
    const visible = page - 380;
    const save = within(sheet).getByRole('button', { name: 'Save details' });
    for (const label of ['Registered name', 'Address line 2', 'Notes']) {
      const field = within(sheet).getByLabelText(label);
      field.focus();
      keyboard.cover(380);
      await wait(450);
      await still(sheet);
      await expect(top(sheet)).toBe(0);
      await expect(Math.round(sheet.getBoundingClientRect().bottom)).toBe(visible);
      const box = field.getBoundingClientRect();
      const body = sheet.querySelector('.kairos-dialog-body')!.getBoundingClientRect();
      await expect(box.bottom).toBeLessThanOrEqual(visible);
      // Its label is above it and in view.
      await expect(box.top - body.top).toBeGreaterThanOrEqual(24);
      await expect(document.elementFromPoint(box.left + 20, box.bottom - 4)).toBe(field);
      if (label !== 'Notes') await expect(save.getBoundingClientRect().top).toBeGreaterThan(visible);

      keyboard.cover(0);
      await wait(450);
      await still(sheet);
      // Save is back, and the field is not under it.
      await expect(Math.round(save.getBoundingClientRect().bottom)).toBeLessThanOrEqual(window.innerHeight);
      const actions = sheet.querySelector('.kairos-dialog-actions')!.getBoundingClientRect();
      await expect(field.getBoundingClientRect().bottom).toBeLessThanOrEqual(actions.top + 0.5);
    }
  } finally {
    keyboard.restore();
  }
};

export const Typing: Story = { render: () => <LongForm />, play: types(false) };
export const TypingOnAShorterPage: Story = { render: () => <LongForm />, play: types(true) };

/** A question opened beside the form, and one opened inside it: one Escape, one press, one sheet. */
async function asks({ canvasElement }: { canvasElement: HTMLElement }) {
  const { sheet } = await openForm(canvasElement);
  const name = within(sheet).getByLabelText('Registered name');
  await userEvent.type(name, 'Breadfruit');
  const question = () => screen.queryByRole('dialog', { name: /^Discard/ }) ?? screen.queryByRole('alertdialog', { name: /^Discard/ });

  await drag(sheet, 60, 600);
  await waitFor(() => expect(question()).not.toBeNull());
  await wait(50);
  await still(question()!);
  // Its scrim covers the form.
  const above = document.elementFromPoint(window.innerWidth / 2, 100)!;
  await expect(sheet.contains(above)).toBe(false);

  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(question()).toBeNull());
  await expect(sheet.isConnected).toBe(true);
  await wait(400);
  await expect(top(sheet)).toBe(48);
  await expect(name).toHaveValue('Breadfruit');

  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(question()).not.toBeNull());
  await userEvent.click(within(question()!).getByRole('button', { name: 'Keep editing' }));
  await waitFor(() => expect(question()).toBeNull());
  await wait(400);
  await expect(question()).toBeNull();
  await expect(sheet.isConnected).toBe(true);

  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(question()).not.toBeNull());
  await userEvent.click(within(question()!).getByRole('button', { name: 'Discard' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

/** The sheet's own question. Cancel is the person's choice, so it asks nothing, and a new opening starts clean. */
export const AsksBeside: Story = {
  render: () => <LongForm />,
  play: async (context) => {
    await asks(context);
    const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const { sheet } = await openForm(context.canvasElement);
    await userEvent.type(within(sheet).getByLabelText('Registered name'), 'B');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Cancel' }));
    await gone();
    const again = await openForm(context.canvasElement);
    await userEvent.click(within(again.sheet).getByRole('button', { name: 'Close' }));
    await gone();
  },
};
export const AsksInside: Story = { render: () => <LongForm inside />, play: asks };

/** Something opened while the sheet is still leaving stays open, and keeps the focus. Otherwise the button that opened the sheet has it. */
export const OpenedAsItLeaves: Story = {
  render: () => <LongForm extra={<OverflowMenu label="INV-0042" items={[{ label: 'Print' }, { label: 'Refund' }]} />} />,
  play: async ({ canvasElement }) => {
    const first = await openForm(canvasElement);
    await userEvent.click(within(first.sheet).getByRole('button', { name: 'Cancel' }));
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions for INV-0042' }));
    const menu = await screen.findByRole('menu');
    await expect(first.sheet.isConnected).toBe(true);
    await waitFor(() => expect(first.sheet.isConnected).toBe(false));
    await wait(100);
    await expect(menu).toHaveAttribute('data-state', 'open');
    await expect(menu.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(menu.isConnected).toBe(false));
    const { opener, sheet } = await openForm(canvasElement);
    await userEvent.click(within(sheet).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(sheet.isConnected).toBe(false));
    await waitFor(() => expect(opener).toHaveFocus());
  },
};

export const ListInside: Story = {
  render: () => <LongForm />,
  play: async ({ canvasElement }) => {
    const { sheet } = await openForm(canvasElement);
    // By what is drawn, not by role: an open list hides the sheet from roles until it has gone.
    const listGone = () => waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull());
    const town = within(sheet).getByRole('combobox', { name: 'Town' });
    await userEvent.click(town);
    await screen.findByRole('listbox');
    // Escape is the list's.
    await userEvent.keyboard('{Escape}');
    await listGone();
    await expect(sheet.isConnected).toBe(true);
    await userEvent.click(town);
    await userEvent.click(await screen.findByRole('option', { name: 'Couva' }));
    await waitFor(() => expect(town).toHaveTextContent('Couva'));
    await expect(sheet.isConnected).toBe(true);
    await listGone();
    // The scrim is the sheet's again, and a choice made counts as something to lose.
    await userEvent.pointer({ keys: '[MouseLeft]', target: document.elementFromPoint(window.innerWidth / 2, 20)! });
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(sheet.isConnected).toBe(false));
  },
};

/** A form that puts the cursor in a field of its own keeps it there. Others start on the cross, as they always have. */
export const CursorPlaced: Story = {
  render: () => <LongForm cursor />,
  play: async ({ canvasElement }) => {
    const { sheet } = await openForm(canvasElement);
    await wait(100);
    await expect(within(sheet).getByLabelText('Short name')).toHaveFocus();
  },
};

export const Menu: Story = {
  render: () => (
    <KairosMenu
      product="Books"
      current="books"
      person={{ name: 'Anisa Mohammed', address: 'anisa@example.com' }}
      answer={null}
      accountUrl="https://account.example.com"
      signOut={() => {}}
    />
  ),
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: /^Books/ });
    await userEvent.click(button);
    const sheet = await screen.findByRole('dialog', { name: 'Kairos menu' });
    await wait(50);
    await still(sheet);
    await expect(sheet.querySelector('[data-row]')).toHaveFocus();
    // A drag that starts on a row moves the sheet.
    const rest = top(sheet);
    await drag(sheet, rest + 120, 260);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(button).toHaveFocus());
  },
};
