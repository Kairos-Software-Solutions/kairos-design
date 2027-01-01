import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import Button from '../../dist/react/Button';
import DisclosureSection from '../../dist/react/DisclosureSection';
import NavSection from '../../dist/react/NavSection';
import OpenCloseMotion from '../../dist/react/OpenCloseMotion';
import { Page, Section } from '../Specimen';

/**
 * What opens, appears and closes inside a page, 0.30.0. Each step reads the
 * height of the thing, or of what is below it, on the way: a jump has no
 * height in between.
 */
const meta = { title: 'Components/Open and close', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj;

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const frame = () => new Promise((done) => requestAnimationFrame(done));

/** Every place `read` was at while `act` played out, until nothing on the page moves. */
async function along(read: () => number, act: () => Promise<unknown>): Promise<number[]> {
  const seen = [read()];
  let watching = true;
  const watch = (async () => {
    while (watching) {
      await frame();
      seen.push(read());
    }
  })();
  await act();
  await frame();
  await waitFor(() => expect(document.getAnimations().filter((each) => each.playState === 'running')).toHaveLength(0));
  await frame();
  watching = false;
  await watch;
  return seen;
}

/** The same with every animation held at its closed end: where the page is a moment after it starts, or before it ends. */
async function held(read: () => number, at: 'start' | 'end', act: () => Promise<unknown>): Promise<number> {
  await act();
  const running = document.getAnimations().filter((each) => !(each instanceof CSSTransition));
  running.forEach((each) => {
    each.pause();
    each.currentTime = at === 'start' ? 0 : 199.99;
  });
  const there = read();
  running.forEach((each) => each.finish());
  await frame();
  await frame();
  return there;
}

/** It went from one place to another through places in between, and never past either. */
async function eased(seen: number[]) {
  const [from, to] = [seen[0], seen[seen.length - 1]];
  await expect(Math.abs(to - from)).toBeGreaterThan(8);
  const between = seen.filter((at) => Math.abs(at - from) > 1 && Math.abs(at - to) > 1);
  await expect(new Set(between.map(Math.round)).size).toBeGreaterThan(2);
  await expect(Math.min(...seen)).toBeGreaterThanOrEqual(Math.min(from, to) - 1);
  await expect(Math.max(...seen)).toBeLessThanOrEqual(Math.max(from, to) + 1);
}

function Parts() {
  const [company, setCompany] = useState(false);
  const [rows, setRows] = useState(['First item']);
  const [step, setStep] = useState(1);
  const [drawn, setDrawn] = useState(false);
  const [filters, setFilters] = useState(false);
  const [note, setNote] = useState(false);
  const [styled, setStyled] = useState(false);
  return (
    <Page title="What opens inside a page" lede="Press each one. What is below moves with it, in and out.">
      <OpenCloseMotion />
      <Section title="A fold" lede="It grows to its height and shrinks back.">
        <DisclosureSection heading="Payments" summary="None yet">
          <p>Nothing has been paid on this invoice.</p>
          <p>A payment shows here as soon as it is recorded.</p>
        </DisclosureSection>
        <p data-testid="under-fold">Under the fold</p>
      </Section>
      <Section title="A fold drawn when it opens" lede="Its contents arrive after the press.">
        <details className="kairos-disclosure" onToggle={(event) => setDrawn(event.currentTarget.open)}>
          <summary className="kairos-disclosure-summary">More options</summary>
          {drawn ? <div className="kairos-disclosure-body"><div style={{ height: 400 }}>Discount, deposit and notes</div></div> : null}
        </details>
        <p data-testid="under-drawn">Under it</p>
      </Section>
      <Section title="Fields under a choice" lede="A gap between fields closes with them.">
        <div className="kairos-form-stack" style={{ display: 'grid', gap: 24 }}>
          <Button aria-expanded={company} onClick={() => setCompany((was) => !was)}>For a company</Button>
          {company ? (
            <label className="kairos-field" data-testid="company">
              <span className="kairos-field-label">Company name</span>
              <input className="kairos-input" defaultValue="Harbour Office" />
            </label>
          ) : null}
          <p data-testid="under-fields">Under the fields</p>
        </div>
      </Section>
      <Section title="A full line in a wrapping row" lede="Hidden and shown, as a list's filters are.">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
          <Button aria-expanded={filters} onClick={() => setFilters((was) => !was)}>Filters</Button>
          <Button>Sort</Button>
          <div hidden={!filters} style={{ flex: '1 1 100%' }}><div style={{ height: 80 }}>Status and date</div></div>
        </div>
        <p data-testid="under-bar">Under the row</p>
      </Section>
      <Section title="A part its own styles hide" lede="Nothing is added or taken away. The button names it.">
        <style>{".story-styled[data-open='false'] > .story-styled-body { display: none; }"}</style>
        <div className="story-styled" data-open={styled ? 'true' : 'false'} style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
          <Button aria-expanded={styled} aria-controls="story-styled-body" onClick={() => setStyled((was) => !was)}>Change period</Button>
          <div id="story-styled-body" className="story-styled-body" style={{ flex: '1 1 100%' }}><div style={{ height: 80 }}>From and to</div></div>
        </div>
        <p data-testid="under-styled">Under it</p>
      </Section>
      <Section title="A menu heading" lede="Its links fold away.">
        <NavSection id="motion-story" label="Get paid"><a href="#quotes" style={{ display: 'block' }}>Quotes</a><a href="#bills" style={{ display: 'block' }}>Bills</a></NavSection>
        <p data-testid="under-menu">Under the menu</p>
      </Section>
      <Section title="A row" lede="Added at the end, taken from anywhere.">
        <div>
          {rows.map((row) => <p key={row} data-row="">{row}</p>)}
        </div>
        <Button onClick={() => setRows((was) => [...was, `Item ${was.length + 1}`])}>Add an item</Button>
        <Button onClick={() => setRows((was) => was.slice(1))}>Remove the first</Button>
      </Section>
      <Section title="One step in place of another" lede="From the old height to the new one.">
        <div>
          {step === 1 ? <div key="one" style={{ height: 60 }}>Step one</div> : <div key="two" style={{ height: 200 }}>Step two</div>}
        </div>
        <Button onClick={() => setStep((was) => (was === 1 ? 2 : 1))}>Next step</Button>
      </Section>
      <Section title="Left alone" lede="Inside data-motion none.">
        <div data-motion="none">{note ? <p data-testid="still">Here at once</p> : null}</div>
        <Button onClick={() => setNote((was) => !was)}>Show the note</Button>
      </Section>
    </Page>
  );
}

export const InsideAPage: Story = {
  render: () => <Parts />,
  play: async ({ canvasElement }) => {
    if (reduced()) return;
    const canvas = within(canvasElement);
    const top = (id: string) => () => canvas.getByTestId(id).getBoundingClientRect().top + window.scrollY;
    const press = (name: string) => () => userEvent.click(canvas.getByRole('button', { name }));

    const details = canvasElement.querySelector('details') as HTMLDetailsElement;
    await eased(await along(top('under-fold'), () => userEvent.click(canvas.getByText('Payments'))));
    await expect(details.open).toBe(true);
    await eased(await along(top('under-fold'), () => userEvent.click(canvas.getByText('Payments'))));
    await expect(details.open).toBe(false);
    await expect(details.hasAttribute('data-folding')).toBe(false);

    await eased(await along(top('under-drawn'), () => userEvent.click(canvas.getByText('More options'))));
    await eased(await along(top('under-drawn'), () => userEvent.click(canvas.getByText('More options'))));
    await expect(document.querySelector('[data-leaving]')).toBeNull();

    const rest = top('under-fields')();
    await eased(await along(top('under-fields'), press('For a company')));
    await expect(canvas.getByRole('textbox')).toHaveValue('Harbour Office');
    await eased(await along(top('under-fields'), press('For a company')));
    await expect(top('under-fields')()).toBe(rest);
    await expect(document.querySelector('[data-leaving]')).toBeNull();

    // Closed, it leaves no gap behind to go in one hop: in a grid, and as the last line of a wrapping row.
    await expect(await held(top('under-fields'), 'start', press('For a company'))).toBeCloseTo(rest, 0);
    await expect(await held(top('under-fields'), 'end', press('For a company'))).toBeCloseTo(rest, 0);
    const bar = top('under-bar')();
    await eased(await along(top('under-bar'), press('Filters')));
    await eased(await along(top('under-bar'), press('Filters')));
    await expect(await held(top('under-bar'), 'start', press('Filters'))).toBeCloseTo(bar, 0);
    await expect(await held(top('under-bar'), 'end', press('Filters'))).toBeCloseTo(bar, 0);

    const styled = top('under-styled')();
    await eased(await along(top('under-styled'), press('Change period')));
    await eased(await along(top('under-styled'), press('Change period')));
    await expect(top('under-styled')()).toBe(styled);
    await expect(await held(top('under-styled'), 'start', press('Change period'))).toBeCloseTo(styled, 0);
    await expect(await held(top('under-styled'), 'end', press('Change period'))).toBeCloseTo(styled, 0);
    await expect(document.querySelector('[data-leaving]')).toBeNull();

    await eased(await along(top('under-menu'), press('Get paid')));
    await eased(await along(top('under-menu'), press('Get paid')));

    const adder = () => canvas.getByRole('button', { name: 'Add an item' }).getBoundingClientRect().top + window.scrollY;
    await eased(await along(adder, press('Add an item')));
    await eased(await along(adder, press('Remove the first')));
    await expect([...canvasElement.querySelectorAll('[data-row]')].map((row) => row.textContent)).toEqual(['Item 2']);

    const next = () => canvas.getByRole('button', { name: 'Next step' }).getBoundingClientRect().top + window.scrollY;
    await eased(await along(next, press('Next step')));
    await eased(await along(next, press('Next step')));

    await userEvent.click(canvas.getByRole('button', { name: 'Show the note' }));
    await expect(canvas.getByTestId('still').getAnimations()).toHaveLength(0);
  },
};

/** Pressed again before it has finished: it turns round, and ends where the last press says. */
export const PressedTwice: Story = {
  render: () => <Parts />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const details = canvasElement.querySelector('details') as HTMLDetailsElement;
    const row = details.querySelector('summary') as HTMLElement;
    const settled = () => waitFor(() => expect(document.getAnimations().filter((each) => each.playState === 'running')).toHaveLength(0));
    row.click();
    await frame();
    row.click();
    await settled();
    await waitFor(() => expect(details.open).toBe(false));
    row.click();
    await settled();
    row.click();
    await frame();
    row.click();
    await settled();
    await expect(details.open).toBe(true);
    const company = canvas.getByRole('button', { name: 'For a company' });
    company.click();
    await frame();
    company.click();
    await frame();
    company.click();
    await settled();
    await waitFor(() => expect(canvasElement.querySelectorAll('input')).toHaveLength(1));
  },
};

/** A required field on its way out is a copy, and doesn't stop the form being saved. */
export const SavedWhileClosing: Story = {
  render: function SavedWhileClosingStory() {
    const [company, setCompany] = useState(true);
    const [saved, setSaved] = useState(0);
    return (
      <Page title="Saved while a field closes">
        <OpenCloseMotion />
        <Section title="A form">
          <form onSubmit={(event) => { event.preventDefault(); setSaved((was) => was + 1); }}>
            {company ? <div><label>Company name <input className="kairos-input" required /></label></div> : null}
            <Button type="button" onClick={() => setCompany(false)}>For a person</Button>
            <Button type="submit">Save</Button>
          </form>
          <p>Saved {saved}</p>
        </Section>
      </Page>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: 'For a person' }).click();
    if (!reduced()) await waitFor(() => expect(canvasElement.querySelector('[data-leaving] input, input')).not.toBeNull());
    await frame();
    const form = canvasElement.querySelector('form') as HTMLFormElement;
    await expect(form.checkValidity()).toBe(true);
    canvas.getByRole('button', { name: 'Save' }).click();
    await waitFor(() => expect(canvas.getByText('Saved 1')).toBeVisible());
    await waitFor(() => expect(canvasElement.querySelector('input')).toBeNull());
  },
};
