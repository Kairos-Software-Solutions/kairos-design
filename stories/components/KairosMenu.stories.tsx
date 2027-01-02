import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import AppShell, { BottomNav, BottomNavLink, NavGroup, NavLink, Sidebar, TopBar } from '../../dist/react/AppShell';
import Button from '../../dist/react/Button';
import KairosMenu, { type KairosMenuAnswer, type KairosMenuProps, type MenuBusiness } from '../../dist/react/KairosMenu';
import { PageHeader } from '../../dist/react/Panel';

/**
 * The one menu of every Kairos app, in the two frames an app has: a side menu
 * with a phone's top bar (Books, Account, Commerce, Calendar), and a top bar
 * alone (Meetings, webmail).
 */
const ACCOUNT = 'https://account.example.com';
const open = (app: string, business = 'b1') => `${ACCOUNT}/open/${app}?business=${business}`;
const LONG = 'Ramdial and Sons Agricultural Supplies, Hardware and Services Company Limited';

const business = (id: string, name: string, over: Partial<MenuBusiness> = {}): MenuBusiness => ({ id, name, current: false, href: open('books', id), missing: null, ...over });

const ANSWER: KairosMenuAnswer = {
  apps: [
    { key: 'webmail', name: 'Webmail', icon: 'mail', href: open('mail') },
    { key: 'books', name: 'Kairos Books', icon: 'books', href: open('books') },
    { key: 'store', name: 'Kairos Commerce', icon: 'store', href: open('store') },
    { key: 'calendar', name: 'Calendar', icon: 'calendar', href: open('calendar') },
    { key: 'meetings', name: 'Meetings', icon: 'meetings', href: open('meetings') },
  ],
  home: { name: 'Kairos Home', href: open('home') },
  menu: {
    person: { name: 'Anisa Mohammed', address: 'anisa@breadfruitandsons.com' },
    account: { href: open('you') },
    businesses: [business('b1', 'Breadfruit and Sons', { current: true }), business('b2', 'Maraval Bakery'), business('b3', LONG, { href: open('home', 'b3'), missing: 'app' })],
    addBusiness: { href: open('add-business') },
  },
};
const withMenu = (over: Partial<NonNullable<KairosMenuAnswer['menu']>>): KairosMenuAnswer => ({ ...ANSWER, menu: { ...ANSWER.menu!, ...over } });

/** Calendar's answer: her mailbox is at one business. */
const MAILBOX = withMenu({
  businesses: [business('b1', 'Breadfruit and Sons', { current: true }), business('b2', 'Maraval Bakery', { href: null, missing: 'mailbox' })],
});

interface FrameProps extends KairosMenuProps {
  /** Meetings and webmail: a top bar at every width. */
  bar?: boolean;
}

function Frame({ bar, ...props }: FrameProps) {
  const menu = <KairosMenu {...props} />;
  const page = (
    <>
      <PageHeader title="Invoices" actions={<Button variant="primary">New invoice</Button>} />
      <div className="kairos-panel kairos-pad">No invoices yet.</div>
    </>
  );
  if (bar) {
    return (
      <div className="kairos-shell-body">
        <header className="kairos-topbar kairos-topbar--switcher"><span className="kairos-topbar-brand">{menu}</span></header>
        <main className="kairos-main">{page}</main>
      </div>
    );
  }
  return (
    <AppShell
      mobileThemeToggle={false}
      sidebar={
        <Sidebar product={props.product} menu={menu} themeSetting={false}>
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
      topbar={<TopBar product={props.product} menu={menu} switcher={<Button size="sm">Menu</Button>} />}
      bottomNav={
        <BottomNav>
          <BottomNavLink href="#home">Home</BottomNavLink>
          <BottomNavLink href="#invoices" current>Invoices</BottomNavLink>
        </BottomNav>
      }
    >
      {page}
    </AppShell>
  );
}

const meta = {
  title: 'Components/Kairos menu',
  component: Frame,
  parameters: { layout: 'fullscreen' },
  args: {
    product: 'Books',
    current: 'books',
    person: { name: 'Anisa Mohammed', address: 'anisa@breadfruitandsons.com' },
    business: 'Breadfruit and Sons',
    answer: ANSWER,
    accountUrl: ACCOUNT,
    switchAccountHref: '#switch',
    signOut: fn(),
  },
} satisfies Meta<typeof Frame>;

export default meta;
type Story = StoryObj<typeof meta>;
type Play = NonNullable<Story['play']>;

const PHONE = { viewport: { value: 'phone390', isRotated: false } };
const DESK = { viewport: { value: 'laptop', isRotated: false } };

const box = (element: Element) => element.getBoundingClientRect();
/** At rest: a phone's sheet waits below the edge for a frame before it moves. */
const still = (element: Element) =>
  waitFor(() => {
    expect(element).not.toHaveAttribute('data-starting-style');
    expect(element.getAnimations({ subtree: true }).filter((a) => a.playState === 'running')).toHaveLength(0);
  });
/** The one on screen: the frame draws it in the side menu and in the phone's bar. */
const button = (root: Element) => [...root.querySelectorAll<HTMLButtonElement>('.kairos-menu-button')].find((one) => box(one).width > 0)!;
const rows = (panel: Element) => [...panel.querySelectorAll('.kairos-menu-row-label')].map((row) => row.textContent);
const row = (panel: HTMLElement, name: string) => within(panel).getByText(name, { selector: '.kairos-menu-row-label' }).closest<HTMLElement>('[data-row]')!;

async function openMenu(root: Element): Promise<HTMLElement> {
  await userEvent.click(button(root));
  const panel = await screen.findByRole('dialog', { name: 'Kairos menu' });
  await still(panel);
  return panel;
}
const openList = (name: string): Play => async ({ canvasElement }) => {
  const panel = await openMenu(canvasElement);
  await userEvent.click(row(panel, name));
  await still(panel);
};

export const Closed: Story = {
  globals: DESK,
  play: async ({ canvasElement }) => {
    const one = button(canvasElement);
    await expect(one).toHaveAccessibleName('Books, Breadfruit and Sons, signed in as Anisa Mohammed');
    await expect(one).toHaveAttribute('aria-expanded', 'false');
    await expect(one.querySelector('.kairos-menu-initials')).toHaveTextContent('AM');
    await expect(box(one).width).toBe(box(canvasElement.querySelector('.kairos-sidebar-brand')!).width);
    await expect(box(one).height).toBeGreaterThanOrEqual(44);
  },
};

/** Name, then address on one line, and the six rows in the owner's order. */
export const Open: Story = {
  globals: DESK,
  play: async ({ canvasElement }) => {
    const panel = await openMenu(canvasElement);
    await expect(rows(panel)).toEqual(['Switch app', 'Switch business', 'Theme', 'Your Kairos account', 'Switch account', 'Sign out']);
    await expect(row(panel, 'Theme')).toHaveTextContent('Same as my device');
    await expect(row(panel, 'Your Kairos account')).toHaveAttribute('href', ANSWER.menu!.account.href);
    await expect(row(panel, 'Switch account')).toHaveAttribute('href', '#switch');
    const address = panel.querySelector('.kairos-menu-address')!;
    await expect(address).toHaveTextContent('anisa@breadfruitandsons.com');
    await expect(box(address).height).toBeLessThan(24);
    await expect(box(panel).top).toBeGreaterThanOrEqual(box(button(canvasElement)).bottom);
    await expect(box(panel).width).toBeGreaterThan(box(canvasElement.querySelector('.kairos-sidebar')!).width);
  },
};

/** The app you are in is ticked and goes nowhere. Kairos Home is last. */
export const Apps: Story = {
  globals: DESK,
  play: async (context) => {
    await openList('Switch app')(context);
    const panel = screen.getByRole('dialog');
    await expect(rows(panel)).toEqual(['Webmail', 'Kairos Books', 'Kairos Commerce', 'Calendar', 'Meetings', 'Kairos Home']);
    const here = row(panel, 'Kairos Books');
    await expect(here).toHaveAttribute('aria-current', 'true');
    await expect(here.tagName).toBe('BUTTON');
    await expect(here.querySelector('.kairos-menu-tick')).not.toBeNull();
    await expect(row(panel, 'Webmail')).toHaveAttribute('href', ANSWER.apps[0].href);
    await expect(panel.querySelectorAll('[aria-current]')).toHaveLength(1);
    // Filled, and a different fill from the panel and from a hovered row.
    await expect(getComputedStyle(here).backgroundColor).not.toBe(getComputedStyle(row(panel, 'Webmail')).backgroundColor);
  },
};

export const Businesses: Story = {
  globals: DESK,
  play: async (context) => {
    await openList('Switch business')(context);
    const panel = screen.getByRole('dialog');
    await expect(rows(panel)).toEqual(['Breadfruit and Sons', 'Maraval Bakery', LONG, 'Add a business']);
    await expect(row(panel, 'Breadfruit and Sons')).toHaveAttribute('aria-current', 'true');
    await expect(row(panel, 'Maraval Bakery')).toHaveAttribute('href', open('books', 'b2'));
    await expect(row(panel, LONG)).toHaveTextContent('You don’t have Books here. Opens Kairos Home.');
    await expect(panel.scrollWidth).toBe(panel.clientWidth);
  },
};

/** The choice applies at once and the list stays, so a person sees both. */
export const Theme: Story = {
  globals: DESK,
  play: async (context) => {
    localStorage.removeItem('kairos.theme');
    const before = document.documentElement.dataset.theme;
    await openList('Theme')(context);
    const panel = screen.getByRole('dialog');
    await expect(row(panel, 'Same as my device')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(row(panel, 'Dark'));
    await expect(document.documentElement.dataset.theme).toBe('dark');
    await expect(row(panel, 'Dark')).toHaveAttribute('aria-pressed', 'true');
    await expect(row(panel, 'Same as my device')).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(row(panel, 'Same as my device'));
    localStorage.removeItem('kairos.theme');
    if (before) document.documentElement.dataset.theme = before;
  },
};

/** Arrows, Home and End, into a list and out of it, Escape from inside one, and focus back on the button. */
export const Keyboard: Story = {
  globals: DESK,
  play: async ({ canvasElement }) => {
    const one = button(canvasElement);
    one.focus();
    await userEvent.keyboard('{Enter}');
    const panel = await screen.findByRole('dialog', { name: 'Kairos menu' });
    await waitFor(() => expect(row(panel, 'Switch app')).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await expect(row(panel, 'Switch business')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(row(panel, 'Sign out')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(row(panel, 'Switch app')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    const back = await within(panel).findByRole('button', { name: 'Back' });
    await expect(back).toHaveFocus();
    await expect(back).toHaveAccessibleDescription('Switch business');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(row(panel, 'Switch business')).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(within(panel).getByRole('button', { name: 'Back' })).toHaveFocus());
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(row(panel, 'Switch business')).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await expect(one).toHaveFocus();
    // It opens on its first list again, not where it was left.
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(rows(screen.getByRole('dialog'))[0]).toBe('Switch app'));
  },
};

/** Two lines, then "…". The button is no wider for it. */
export const LongBusiness: Story = {
  globals: DESK,
  args: { business: LONG },
  play: async ({ canvasElement }) => {
    const under = button(canvasElement).querySelector('.kairos-menu-under')!;
    await expect(under.scrollHeight).toBeGreaterThan(under.clientHeight);
    await expect(Math.round(box(under).height / parseFloat(getComputedStyle(under).lineHeight))).toBe(2);
  },
};

export const Commerce: Story = {
  globals: DESK,
  args: { product: 'Commerce', current: 'store', shop: true },
  play: async ({ canvasElement }) => {
    const panel = await openMenu(canvasElement);
    await expect(rows(panel)[1]).toBe('Switch shop');
  },
};

/** An app that belongs to a mailbox: the address under the name, and a business with no mailbox says so. */
export const Mailbox: Story = {
  globals: DESK,
  args: { product: 'Calendar', current: 'calendar', business: undefined, answer: MAILBOX },
  play: async (context) => {
    const one = button(context.canvasElement);
    await expect(one).toHaveAccessibleName('Calendar, signed in as Anisa Mohammed');
    await expect(one.querySelector('.kairos-menu-under')).toHaveTextContent('anisa@breadfruitandsons.com');
    await openList('Switch business')(context);
    const panel = screen.getByRole('dialog');
    const none = row(panel, 'Maraval Bakery');
    await expect(none).toHaveTextContent('You have no mailbox here');
    await expect(none).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(none);
    await expect(panel).toBeVisible();
    await expect(panel).toHaveTextContent('press Switch account');
  },
};

export const OneBusiness: Story = {
  globals: DESK,
  args: { answer: withMenu({ businesses: [business('b1', 'Breadfruit and Sons', { current: true })] }) },
  play: async ({ canvasElement }) => {
    await expect(rows(await openMenu(canvasElement))[1]).toBe('Switch or add a business');
  },
};

/** Opened while the page is still loading: it stays open when the page is done, and closes only on a page the browser kept. */
export const OpenWhileLoading: Story = {
  globals: DESK,
  play: async ({ canvasElement }) => {
    const panel = await openMenu(canvasElement);
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }));
    await new Promise((done) => setTimeout(done, 100));
    await expect(panel).toBeVisible();
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    await waitFor(() => expect(panel).not.toBeInTheDocument());
  },
};

/** One business and no way to add another: a row that would open an empty list isn't there. */
export const OnlyBusiness: Story = {
  globals: DESK,
  args: { answer: withMenu({ businesses: [business('b1', 'Breadfruit and Sons', { current: true })], addBusiness: null }) },
  play: async ({ canvasElement }) => {
    await expect(rows(await openMenu(canvasElement)).some((name) => /business/i.test(name ?? ''))).toBe(false);
  },
};

/** Someone with no business yet: their address under the name, and a row that goes straight to adding one. */
export const NoBusiness: Story = {
  globals: DESK,
  args: { product: 'Account', current: 'account', business: null, answer: { ...withMenu({ businesses: [] }), apps: [] } },
  play: async (context) => {
    await expect(button(context.canvasElement).querySelector('.kairos-menu-under')).toHaveTextContent('anisa@breadfruitandsons.com');
    await expect(row(await openMenu(context.canvasElement), 'Add a business')).toHaveAttribute('href', ANSWER.menu!.addBusiness!.href);
  },
};

/** No name on the account: the address is the name, once. */
export const NoName: Story = {
  globals: DESK,
  args: { person: { address: 'anisa@breadfruitandsons.com' }, answer: withMenu({ person: { name: null, address: 'anisa@breadfruitandsons.com' } }) },
  play: async ({ canvasElement }) => {
    const panel = await openMenu(canvasElement);
    await expect(within(panel).getAllByText(/^anisa@$/)).toHaveLength(1);
    await expect(button(canvasElement).querySelector('.kairos-menu-initials')).toHaveTextContent('A');
  },
};

export const LoadingApps: Story = {
  globals: DESK,
  args: { answer: undefined },
  play: async (context) => {
    await openList('Switch app')(context);
    const panel = screen.getByRole('dialog');
    await expect(within(panel).getByRole('status')).toHaveTextContent('Loading your apps…');
    await expect(row(panel, 'Kairos Home')).toHaveAttribute('href', `${ACCOUNT}/`);
  },
};
export const LoadingBusinesses: Story = {
  globals: DESK,
  args: { answer: undefined },
  play: openList('Switch business'),
};

/** Account didn't answer: said plainly in the list, and everything else works. */
export const NoAnswer: Story = {
  globals: DESK,
  args: { answer: null },
  play: async (context) => {
    const panel = await openMenu(context.canvasElement);
    await expect(row(panel, 'Your Kairos account')).toHaveAttribute('href', `${ACCOUNT}/you`);
    await userEvent.click(row(panel, 'Switch business'));
    await expect(within(panel).getByRole('status')).toHaveTextContent('We couldn’t load your businesses. Try again in a minute.');
    await still(panel);
  },
};
export const NoAnswerApps: Story = {
  globals: DESK,
  args: { answer: null },
  play: openList('Switch app'),
};

/** Something unsent: asked once, in the menu, in the app's words. */
export const Unsent: Story = {
  globals: DESK,
  args: { unsaved: () => 'Your email isn’t sent yet. Signing out deletes it.', signOut: fn() },
  play: async ({ canvasElement, args }) => {
    const panel = await openMenu(canvasElement);
    await userEvent.click(row(panel, 'Sign out'));
    const words = await within(panel).findByText(/isn’t sent yet/);
    await still(panel);
    await expect(words).toBeVisible();
    await expect(args.signOut).not.toHaveBeenCalled();
    await expect(within(panel).getByRole('button', { name: 'Back' })).toHaveFocus();
  },
};
export const UnsentThenOut: Story = {
  globals: DESK,
  args: { unsaved: async () => 'Your email isn’t sent yet. Signing out deletes it.', signOut: fn() },
  play: async ({ canvasElement, args }) => {
    const panel = await openMenu(canvasElement);
    await userEvent.click(row(panel, 'Sign out'));
    await userEvent.click(await within(panel).findByText('Sign out anyway'));
    await expect(args.signOut).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  },
};
export const SigningOut: Story = {
  globals: DESK,
  args: { signOut: fn(() => new Promise<void>(() => {})) },
  play: async ({ canvasElement }) => {
    const panel = await openMenu(canvasElement);
    await userEvent.click(row(panel, 'Sign out'));
    await expect(await within(panel).findByText('Signing out…')).toBeInTheDocument();
  },
};
export const SignOutFailed: Story = {
  globals: DESK,
  args: { signOut: fn(async () => { throw new Error('offline'); }) },
  play: async ({ canvasElement }) => {
    const panel = await openMenu(canvasElement);
    await userEvent.click(row(panel, 'Sign out'));
    await expect(await within(panel).findByRole('status')).toHaveTextContent('We couldn’t sign you out. Check your connection and try again.');
    await expect(row(panel, 'Sign out')).not.toHaveAttribute('aria-disabled');
  },
};
export const SignOutNote: Story = {
  globals: DESK,
  args: { signOutNote: 'Commerce stays signed in.' },
  play: async ({ canvasElement }) => {
    await expect(row(await openMenu(canvasElement), 'Sign out')).toHaveTextContent('Commerce stays signed in.');
  },
};

/** Meetings and webmail: no side menu, so the same button sits in the bar. */
export const TopBarOnly: Story = {
  globals: DESK,
  args: { product: 'Meetings', current: 'meetings', business: undefined, answer: MAILBOX, bar: true },
  play: async ({ canvasElement }) => { await openMenu(canvasElement); },
};

/* A phone: from the bottom, the full width, nothing shorter than a finger. */

export const PhoneClosed: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    await expect(box(button(canvasElement)).height).toBeGreaterThanOrEqual(44);
    // The mark is on the page's left edge.
    await expect(box(button(canvasElement).querySelector('.kairos-product-lockup')!).left).toBe(box(canvasElement.querySelector('.kairos-page-title')!).left);
  },
};
export const PhoneOpen: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const panel = await openMenu(canvasElement);
    await expect(Math.round(box(panel).bottom)).toBe(window.innerHeight);
    await expect(box(panel).width).toBe(document.documentElement.clientWidth);
    for (const one of panel.querySelectorAll('[data-row], .kairos-menu-close')) await expect(box(one).height).toBeGreaterThanOrEqual(44);
    await expect(panel.scrollWidth).toBe(panel.clientWidth);
  },
};
export const PhoneApps: Story = { globals: PHONE, play: openList('Switch app') };
export const PhoneBusinesses: Story = { globals: PHONE, args: { business: LONG }, play: openList('Switch business') };
export const PhoneTheme: Story = { globals: PHONE, play: openList('Theme') };
export const PhoneMailbox: Story = {
  globals: PHONE,
  args: { product: 'Calendar', current: 'calendar', business: undefined, answer: MAILBOX },
  play: openList('Switch business'),
};
export const PhoneClosesBackToTheButton: Story = {
  globals: PHONE,
  play: async ({ canvasElement }) => {
    const panel = await openMenu(canvasElement);
    await userEvent.click(within(panel).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await expect(button(canvasElement)).toHaveFocus();
  },
};
/** Thirty businesses on a short phone: Back stays, the list scrolls. */
export const PhoneMany: Story = {
  globals: { viewport: { value: 'phone320', isRotated: false } },
  args: { answer: withMenu({ businesses: Array.from({ length: 30 }, (_, i) => business(`m${i}`, `Business number ${i + 1}`, { current: i === 0 })) }) },
  play: async (context) => {
    await openList('Switch business')(context);
    const panel = screen.getByRole('dialog');
    const list = panel.querySelector('.kairos-menu-rows')!;
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    await expect(box(panel).top).toBeGreaterThanOrEqual(0);
    await expect(box(within(panel).getByRole('button', { name: 'Back' })).top).toBeGreaterThanOrEqual(0);
  },
};
