import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import Dialog from '../../dist/react/Dialog';
import Sheet from '../../dist/react/Sheet';
import Button from '../../dist/react/Button';
import InputField, { SelectField } from '../../dist/react/Field';
import { Page } from '../Specimen';

/**
 * The pop-up and the side panel, 0.21.0.
 *
 * Built after Account's pop-ups failed on phones (kairos-plans
 * account-setup-onboarding, audit C): a 16-field form ran off the top and
 * bottom of an iPhone, the close cross scrolled away, and Save sat under the
 * keyboard. Every story here opens the long form and measures the three
 * things that failed: the box fits the visible screen, the close is on it,
 * and Save is on it — before scrolling and after.
 */
const meta = {
  title: 'Components/Dialog and Sheet',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const FIELDS = [
  'Registered name',
  'Short name',
  'Tax number',
  'Address line 1',
  'Address line 2',
  'Town or city',
  'Contact email',
  'Contact phone',
  'Website',
  'Business registration number',
];

function DetailsForm({ onDone }: { onDone: () => void }) {
  return (
    <form
      className="kairos-form-stack"
      onSubmit={(event) => {
        event.preventDefault();
        onDone();
      }}
    >
      {FIELDS.map((label) => (
        <InputField key={label} label={label} name={label} />
      ))}
      <SelectField label="Time zone" defaultValue="America/Port_of_Spain">
        <option value="America/Port_of_Spain">Port of Spain</option>
        <option value="America/New_York">New York</option>
      </SelectField>
      <div className="kairos-dialog-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button variant="primary" type="submit">
          Save details
        </Button>
      </div>
    </form>
  );
}

function LongDialog() {
  const [open, setOpen] = useState(false);
  return (
    <Page title="A long form in a dialog" lede="The head stays, the body scrolls, and Save stays at the bottom.">
      <div>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Change details
        </Button>
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Business details"
        description="As they appear on your invoices and to Kairos."
      >
        <DetailsForm onDone={() => setOpen(false)} />
      </Dialog>
    </Page>
  );
}

function LongSheet() {
  const [open, setOpen] = useState(false);
  return (
    <Page title="A long form in a sheet" lede="From the right on a desktop, from the bottom on a phone.">
      <div>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Change details
        </Button>
      </div>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Business details"
        description="As they appear on your invoices and to Kairos."
      >
        <DetailsForm onDone={() => setOpen(false)} />
      </Sheet>
    </Page>
  );
}

const inView = (rect: DOMRect) =>
  rect.top >= -0.5 && rect.left >= -0.5 && rect.bottom <= window.innerHeight + 0.5 && rect.right <= window.innerWidth + 0.5;

/** Opens the form and checks the box, the close and Save are on screen, before and after scrolling. */
async function measure(canvasElement: HTMLElement, kind: 'dialog' | 'sheet') {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'Change details' }));
  const dialog = await screen.findByRole('dialog', { name: 'Business details' });
  // Let the arrival finish so the box is where it rests. A phone's sheet waits below the edge for a frame first.
  await waitFor(() => expect(dialog).not.toHaveAttribute('data-starting-style'));
  await waitFor(() => expect(dialog.getAnimations().filter((a) => a.playState === 'running')).toHaveLength(0));

  const body = dialog.querySelector('.kairos-dialog-body') as HTMLElement;
  const close = within(dialog).getByRole('button', { name: 'Close' });
  const save = within(dialog).getByRole('button', { name: 'Save details' });
  const box = dialog.getBoundingClientRect();
  const phone = window.matchMedia('(max-width: 640px)').matches;

  // A phone's long sheet is as tall as the screen and rests lower, so its foot is past the edge and everything in it is not.
  if (!phone) await expect(inView(box)).toBe(true);
  await expect(inView(close.getBoundingClientRect())).toBe(true);
  await expect(inView(save.getBoundingClientRect())).toBe(true);
  await expect(dialog).toHaveAccessibleDescription('As they appear on your invoices and to Kairos.');

  if (phone) {
    // A bottom sheet: the full width, on the bottom edge, a strip left above.
    await expect(box.bottom).toBeGreaterThanOrEqual(window.innerHeight - 0.5);
    await expect(Math.round(body.getBoundingClientRect().bottom)).toBe(window.innerHeight);
    await expect(Math.abs(box.width - window.innerWidth)).toBeLessThan(1);
    await expect(box.top).toBeGreaterThanOrEqual(47.5);
  } else if (kind === 'sheet') {
    // A side panel: on the right edge, the full height.
    await expect(Math.abs(box.right - window.innerWidth)).toBeLessThan(1);
    await expect(Math.abs(box.height - window.innerHeight)).toBeLessThan(1);
  } else {
    // Centred, with room around it.
    await expect(Math.abs(box.left - (window.innerWidth - box.right))).toBeLessThan(1);
    await expect(box.top).toBeGreaterThanOrEqual(23.5);
  }

  // The form is taller than the box, and only the body scrolls.
  await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
  body.scrollTop = body.scrollHeight / 2;
  await expect(inView(close.getBoundingClientRect())).toBe(true);
  await expect(inView(save.getBoundingClientRect())).toBe(true);
  // Save sits inside the body's visible part, not over the head.
  await expect(save.getBoundingClientRect().bottom).toBeLessThanOrEqual(body.getBoundingClientRect().bottom + 0.5);
  body.scrollTop = body.scrollHeight;
  await expect(inView(save.getBoundingClientRect())).toBe(true);

  // 0.21.1: a field focused near the foot stops above the stuck actions, not
  // under them (the testers' 390x420 and 320x400 failure).
  const fields = within(dialog).getAllByRole('textbox');
  const last = fields[fields.length - 1];
  const actions = dialog.querySelector('.kairos-dialog-actions') as HTMLElement;
  // Park the field under the actions row first, where a tap on the field
  // above it would leave it, then focus it.
  body.scrollTop = 0;
  body.scrollTop += last.getBoundingClientRect().bottom - (actions.getBoundingClientRect().bottom - 4);
  await expect(last.getBoundingClientRect().bottom).toBeGreaterThan(actions.getBoundingClientRect().top);
  last.focus();
  await waitFor(() => expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(actions.getBoundingClientRect().top + 0.5));
  last.blur();

  await userEvent.click(close);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

export const LongFormDialog: Story = {
  render: () => <LongDialog />,
  play: ({ canvasElement }) => measure(canvasElement, 'dialog'),
};

export const LongFormDialog390: Story = {
  name: 'Long form dialog, 390px',
  globals: { viewport: { value: 'phone390' } },
  render: () => <LongDialog />,
  play: ({ canvasElement }) => measure(canvasElement, 'dialog'),
};

export const LongFormDialog360: Story = {
  name: 'Long form dialog, 360px',
  globals: { viewport: { value: 'phone360' } },
  render: () => <LongDialog />,
  play: ({ canvasElement }) => measure(canvasElement, 'dialog'),
};

export const LongFormDialog320: Story = {
  name: 'Long form dialog, 320px',
  globals: { viewport: { value: 'phone320' } },
  render: () => <LongDialog />,
  play: ({ canvasElement }) => measure(canvasElement, 'dialog'),
};

/**
 * 390px with about 400px left above the keyboard: what Android gives a page
 * that asks for `interactive-widget=resizes-content`, and what the dialog's
 * `visualViewport` reading gives it on iOS.
 */
export const LongFormDialogKeyboard: Story = {
  name: 'Long form dialog, keyboard up',
  globals: { viewport: { value: 'keyboard' } },
  render: () => <LongDialog />,
  play: ({ canvasElement }) => measure(canvasElement, 'dialog'),
};

export const LongFormSheet: Story = {
  render: () => <LongSheet />,
  play: ({ canvasElement }) => measure(canvasElement, 'sheet'),
};

export const LongFormSheet390: Story = {
  name: 'Long form sheet, 390px',
  globals: { viewport: { value: 'phone390' } },
  render: () => <LongSheet />,
  play: ({ canvasElement }) => measure(canvasElement, 'sheet'),
};

/** A short dialog keeps its own height: nothing to scroll, no line over the actions. */
export const ShortDialog: Story = {
  render: function ShortDialogStory() {
    const [open, setOpen] = useState(false);
    return (
      <Page title="A short dialog" lede="It is as tall as what it holds.">
        <div>
          <Button onClick={() => setOpen(true)}>Change quota</Button>
        </div>
        <Dialog open={open} onClose={() => setOpen(false)} title="Change quota">
          <form className="kairos-form-stack" onSubmit={(event) => event.preventDefault()}>
            <InputField label="Quota in GB" name="quota" defaultValue="10" inputMode="numeric" />
            <div className="kairos-dialog-actions">
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="primary" type="submit">
                Save quota
              </Button>
            </div>
          </form>
        </Dialog>
      </Page>
    );
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Change quota' }));
    const dialog = await screen.findByRole('dialog', { name: 'Change quota' });
    const body = dialog.querySelector('.kairos-dialog-body') as HTMLElement;
    await expect(body.scrollHeight).toBeLessThanOrEqual(body.clientHeight + 1);
    // No description given: none is claimed.
    await expect(dialog.hasAttribute('aria-describedby')).toBe(false);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  },
};

const question = () => screen.queryByRole('dialog', { name: "Discard what you've entered?" });

/** 0.32.0: nothing typed, it closes; something typed, it asks, with focus on the answer that loses nothing. */
export const AsksBeforeItCloses: Story = {
  render: () => <LongDialog />,
  play: async ({ canvasElement }) => {
    const opener = within(canvasElement).getByRole('button', { name: 'Change details' });
    await userEvent.click(opener);
    await screen.findByRole('dialog', { name: 'Business details' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await userEvent.click(opener);
    const dialog = await screen.findByRole('dialog', { name: 'Business details' });
    const field = within(dialog).getAllByRole('textbox')[0];
    await userEvent.type(field, 'x');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(question()).not.toBeNull());
    await expect(question()).toHaveAccessibleDescription("It hasn't been saved.");
    const keep = within(question()!).getByRole('button', { name: 'Keep editing' });
    await waitFor(() => expect(keep).toHaveFocus());
    await userEvent.click(keep);
    await waitFor(() => expect(question()).toBeNull());
    await waitFor(() => expect(field).toHaveFocus());
    await expect((field as HTMLInputElement).value).toContain('x');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(opener).toHaveFocus());
  },
};

/** A search is not work, and neither is a dialog that says so. */
export const ClosesWithoutAsking: Story = {
  render: function ClosesWithoutAskingStory() {
    const [open, setOpen] = useState<'search' | 'saves' | null>(null);
    return (
      <Page title="Nothing to lose" lede="A search, and a dialog that saves as it goes.">
        <div>
          <Button onClick={() => setOpen('search')}>Find a customer</Button>
          <Button onClick={() => setOpen('saves')}>Settings</Button>
        </div>
        <Dialog open={open === 'search'} onClose={() => setOpen(null)} title="Find a customer">
          <InputField label="Name" name="find" type="search" />
        </Dialog>
        <Dialog open={open === 'saves'} onClose={() => setOpen(null)} title="Settings" unsaved={false}>
          <InputField label="Name" name="saves" />
        </Dialog>
      </Page>
    );
  },
  play: async ({ canvasElement }) => {
    for (const name of ['Find a customer', 'Settings']) {
      await userEvent.click(within(canvasElement).getByRole('button', { name }));
      const dialog = await screen.findByRole('dialog', { name });
      await userEvent.type(within(dialog).getByLabelText('Name'), 'Bread');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await waitFor(() => expect(within(canvasElement).getByRole('button', { name })).toHaveFocus());
    }
  },
};
