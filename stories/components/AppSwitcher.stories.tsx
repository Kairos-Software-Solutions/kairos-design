import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import AccountMenu from '../../dist/react/AccountMenu';
import AppShell, { BottomNav, BottomNavLink, NavGroup, NavLink, Sidebar, TopBar } from '../../dist/react/AppShell';
import type { AppSwitcherList, SwitcherApp } from '../../dist/react/AppSwitcher';
import Button from '../../dist/react/Button';
import { PageHeader } from '../../dist/react/Panel';
import { SelectField } from '../../dist/react/Field';

/**
 * The product name as the way to a person's other Kairos apps.
 *
 * Each story is a whole app frame, laid out as Books lays out its own: the
 * main action first under the name, the business switcher and the account at
 * the foot. The switcher is judged by what it covers and what it moves, and
 * neither shows in a story of the part alone.
 */
const open = (app: string) => `https://account.example.com/open/${app}?business=b1`;

const APPS: SwitcherApp[] = [
  { key: 'webmail', name: 'Webmail', icon: 'mail', href: open('mail') },
  { key: 'books', name: 'Kairos Books', icon: 'books', href: open('books') },
  { key: 'store', name: 'Kairos Commerce', icon: 'store', href: open('store') },
  { key: 'calendar', name: 'Calendar', icon: 'calendar', href: open('calendar') },
  { key: 'meetings', name: 'Meetings', icon: 'meetings', href: open('meetings') },
];
const LIST: AppSwitcherList = {
  apps: APPS,
  home: { name: 'Kairos Home', href: 'https://account.example.com/' },
  currentKey: 'books',
};
const LONG_BUSINESS = 'Ramdial & Sons Agricultural Supplies and Services Limited';

interface FrameProps {
  product?: string;
  appSwitcher?: AppSwitcherList | null;
  business?: string;
}

function Frame({ product = 'Books', appSwitcher, business }: FrameProps) {
  const businesses = (label: string) =>
    business ? (
      <SelectField label={label} defaultValue="a">
        <option value="a">{business}</option>
        <option value="b">Maraval Bakery</option>
      </SelectField>
    ) : null;
  return (
    <AppShell
      mobileThemeToggle={false}
      sidebar={
        <Sidebar
          product={product}
          appSwitcher={appSwitcher}
          themeSetting={false}
          footer={
            <>
              {businesses('Business')}
              <AccountMenu name="Anisa Mohammed" email="anisa@example.com" accountHref="#account" signOut={{ href: '#out' }} />
            </>
          }
        >
          <Button variant="primary" className="kairos-block">New</Button>
          <NavGroup>
            <NavLink href="#home">Home</NavLink>
          </NavGroup>
          <NavGroup label="Get paid">
            <NavLink href="#invoices" current>Invoices</NavLink>
            <NavLink href="#quotes">Quotes</NavLink>
            <NavLink href="#payments">Payments</NavLink>
          </NavGroup>
        </Sidebar>
      }
      topbar={
        <TopBar
          product={product}
          appSwitcher={appSwitcher}
          switcher={
            <AccountMenu name="Anisa Mohammed" email="anisa@example.com" accountHref="#account" signOut={{ href: '#out' }} placement="topbar" />
          }
        />
      }
      bottomNav={
        <BottomNav>
          <BottomNavLink href="#home">Home</BottomNavLink>
          <BottomNavLink href="#invoices" current>Invoices</BottomNavLink>
          <BottomNavLink onClick={() => {}}>Menu</BottomNavLink>
        </BottomNav>
      }
    >
      <PageHeader title="Invoices" actions={<Button variant="primary">New invoice</Button>} />
      <div className="kairos-panel kairos-pad">No invoices yet.</div>
    </AppShell>
  );
}

const meta = {
  title: 'Components/App switcher',
  component: Frame,
  parameters: { layout: 'fullscreen' },
  args: { appSwitcher: LIST },
} satisfies Meta<typeof Frame>;

export default meta;
type Story = StoryObj<typeof meta>;

const PHONE = { viewport: { value: 'phone390', isRotated: false } };
const DESK = { viewport: { value: 'wide', isRotated: false } };

const box = (element: Element) => element.getBoundingClientRect();
const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
/** Settled, so a box is measured where it ends up. */
const still = (element: Element) =>
  waitFor(() => expect(element.getAnimations().filter((a) => a.playState === 'running')).toHaveLength(0));
/** Radix hides the page from a screen reader while a sheet is open, so look by class. */
const trigger = (root: Element, bar: string) => root.querySelector<HTMLButtonElement>(`${bar} .kairos-app-switcher-trigger`)!;

export const Closed: Story = {
  globals: DESK,
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Books, switch app' });
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(box(button).height).toBeGreaterThanOrEqual(44);
    await expect(box(button).width).toBe(box(canvasElement.querySelector('.kairos-sidebar-brand')!).width);
  },
};

/** Below the name, beside the sidebar, and off the app's own New button. */
export const Open: Story = {
  globals: DESK,
  play: async ({ canvasElement }) => {
    const button = trigger(canvasElement, '.kairos-sidebar');
    await userEvent.click(button);
    const menu = await screen.findByRole('menu', { name: 'Books, switch app' });
    await still(menu);

    await expect(box(menu).top).toBeGreaterThanOrEqual(box(button).bottom);
    await expect(overlaps(box(menu), box(within(canvasElement).getByRole('button', { name: 'New' })))).toBe(false);

    const items = within(menu).getAllByRole('menuitem');
    await expect(items.map((item) => item.textContent)).toEqual([
      'Webmail', 'Kairos Books', 'Kairos Commerce', 'Calendar', 'Meetings', 'Kairos Home',
    ]);
    await expect(items[0]).toHaveAttribute('href', APPS[0].href);
    await expect(items[1]).toHaveAttribute('aria-current', 'true');
    await expect(items[1].tagName).not.toBe('A');
  },
};

/** Arrow keys, a letter, Escape, and focus back on the name. */
export const Keyboard: Story = {
  globals: DESK,
  play: async ({ canvasElement }) => {
    const button = trigger(canvasElement, '.kairos-sidebar');
    button.focus();
    await userEvent.keyboard('{Enter}');
    const menu = await screen.findByRole('menu');
    const item = (name: string) => within(menu).getByRole('menuitem', { name });
    await waitFor(() => expect(item('Webmail')).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await expect(item('Kairos Books')).toHaveFocus();
    await userEvent.keyboard('m');
    await waitFor(() => expect(item('Meetings')).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    await expect(button).toHaveFocus();
  },
};

/** Nothing to switch to: the name as it was before this part existed. */
export const OneApp: Story = {
  globals: DESK,
  args: { appSwitcher: { ...LIST, apps: [APPS[1]] } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[class*="kairos-app-switcher"]')).toBeNull();
    await expect(canvasElement.querySelectorAll('.kairos-product-lockup')).toHaveLength(2);
  },
};

/**
 * An app whose typeface needs no nudge says so once, on the root, and the names
 * in the list follow it as the product name does. The list is drawn outside the
 * app's frame, so the setting has to reach it there. In 0.24.0 it did not.
 */
export const NoNudge: Story = {
  globals: DESK,
  beforeEach: () => {
    document.documentElement.style.setProperty('--kairos-product-name-nudge', '0px');
    return () => {
      document.documentElement.style.removeProperty('--kairos-product-name-nudge');
    };
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(trigger(canvasElement, '.kairos-sidebar'));
    const menu = await screen.findByRole('menu');
    const names = [canvasElement.querySelector('.kairos-sidebar .kairos-product-name')!, ...menu.querySelectorAll('.kairos-app-item-name')];
    await expect(names).toHaveLength(7);
    for (const name of names) await expect(getComputedStyle(name).top).toBe('0px');
  },
};

const NO_ANSWER: AppSwitcherList = { ...LIST, apps: [] };

/** Account did not answer: one line, Kairos Home, and no rule above it. */
export const HomeOnly: Story = {
  globals: DESK,
  args: { appSwitcher: NO_ANSWER },
  play: async ({ canvasElement }) => {
    await userEvent.click(trigger(canvasElement, '.kairos-sidebar'));
    const menu = await screen.findByRole('menu');
    await still(menu);
    const items = within(menu).getAllByRole('menuitem');
    await expect(items.map((item) => item.textContent)).toEqual(['Kairos Home']);
    await expect(items[0]).toHaveAttribute('href', LIST.home.href);
    await expect(within(menu).queryByRole('separator')).toBeNull();
  },
};

export const PhoneHomeOnly: Story = {
  globals: PHONE,
  args: { appSwitcher: NO_ANSWER },
  play: async ({ canvasElement }) => {
    await userEvent.click(trigger(canvasElement, '.kairos-topbar'));
    const sheet = await screen.findByRole('dialog', { name: 'Kairos apps' });
    await still(sheet);
    await expect(within(sheet).getAllByRole('link').map((link) => link.textContent)).toEqual(['Kairos Home']);
    await expect(sheet.querySelector('.kairos-app-list-home')).toBeNull();
  },
};

const LONG: AppSwitcherList = {
  ...LIST,
  apps: [...APPS, { key: 'app_7', name: 'Ramdial Staff Rostering and Leave Requests', icon: 'roster', href: open('app_7') }],
};

/** A long app name wraps. An icon name this package does not know draws the general one. */
export const LongNames: Story = {
  globals: DESK,
  args: { product: 'Bookkeeper', appSwitcher: LONG, business: LONG_BUSINESS },
  play: async ({ canvasElement }) => {
    await userEvent.click(trigger(canvasElement, '.kairos-sidebar'));
    const menu = await screen.findByRole('menu');
    await still(menu);
    await expect(menu.scrollWidth).toBe(menu.clientWidth);
    const long = within(menu).getByRole('menuitem', { name: /Rostering/ });
    await expect(long.querySelectorAll('svg rect')).toHaveLength(4);
  },
};

export const BesideBusinessSwitcher: Story = {
  globals: DESK,
  args: { business: LONG_BUSINESS },
};

export const PhoneClosed: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const button = trigger(canvasElement, '.kairos-topbar');
    await expect(box(button).height).toBeGreaterThanOrEqual(44);
    await expect(overlaps(box(button), box(canvasElement.querySelector('.kairos-topbar .kairos-account-trigger')!))).toBe(false);
  },
};

export const PhoneSheetOpen: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const button = trigger(canvasElement, '.kairos-topbar');
    await userEvent.click(button);
    const sheet = await screen.findByRole('dialog', { name: 'Kairos apps' });
    await still(sheet);
    await expect(Math.round(box(sheet).bottom)).toBe(window.innerHeight);

    const links = within(sheet).getAllByRole('link');
    await expect(links.map((link) => link.textContent)).toEqual(['Webmail', 'Kairos Commerce', 'Calendar', 'Meetings', 'Kairos Home']);
    for (const link of links) await expect(box(link).height).toBeGreaterThanOrEqual(44);
    await expect(within(sheet).getByText('Kairos Books').parentElement).toHaveAttribute('aria-current', 'true');
  },
};

export const PhoneLongNames: Story = {
  globals: PHONE,
  args: { product: 'Bookkeeper', appSwitcher: LONG, business: LONG_BUSINESS },
  play: async ({ canvasElement }) => {
    await userEvent.click(trigger(canvasElement, '.kairos-topbar'));
    const sheet = await screen.findByRole('dialog', { name: 'Kairos apps' });
    await still(sheet);
    await expect(sheet.scrollWidth).toBe(sheet.clientWidth);
  },
};

/** Escape closes the sheet and the name has focus again. */
export const PhoneClosesBackToTheName: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const button = trigger(canvasElement, '.kairos-topbar');
    button.focus();
    await userEvent.keyboard('{Enter}');
    await still(await screen.findByRole('dialog'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await expect(button).toHaveFocus();
  },
};

/**
 * The logo and the name stay on the same pixels when the arrow arrives.
 * Two frames would fight over one window, so this measures the sidebar's
 * plaque and the top bar with and without a list, stacked.
 */
export const TheLogoDoesNotMove: Story = {
  render: () => (
    <>
      {[null, LIST].map((appSwitcher, index) => (
        <section key={index} aria-label={index ? 'With a list' : 'Without'} data-testid={index ? 'with' : 'without'}>
          <TopBar product="Books" appSwitcher={appSwitcher} switcher={<Button size="sm">Menu</Button>} />
          <div style={{ display: 'grid', height: 300 }}>
            <Sidebar product="Books" label={index ? 'With' : 'Without'} appSwitcher={appSwitcher} themeSetting={false}>
              <NavLink href="#home">Home</NavLink>
            </Sidebar>
          </div>
        </section>
      ))}
    </>
  ),
  globals: DESK,
  play: async ({ canvasElement }) => {
    const measure = (id: string) => {
      const root = within(canvasElement).getByTestId(id);
      return ['.kairos-topbar', '.kairos-sidebar-brand'].flatMap((bar) => {
        const frame = root.querySelector(bar)!;
        return ['.kairos-product-lockup', '.kairos-product-name', '.kairos-product-lockup-rule'].map((part) => {
          const b = box(frame.querySelector(part)!);
          return [bar, part, b.left - box(frame).left, b.top - box(frame).top, b.width, b.height, box(frame).height];
        });
      });
    };
    await expect(measure('with')).toEqual(measure('without'));
  },
};
