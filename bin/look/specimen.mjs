/**
 * The shared parts that keep going wrong, drawn on an app's own page.
 *
 * A page that needs no sign-in has the app's fonts and stylesheets but few of
 * its parts, so they are added here, in the app's own wrapper, where every rule
 * the app wrote over the package reaches them. That is the point: twice the
 * package was right and an app's own rule was not.
 */

/**
 * Three sets of tabs: short words, words with numbers, and more than a phone
 * can hold in a row. `room` is what `segmentStyle` answers for them, written
 * out because this runs without a compiler; `tests/look.test.mjs` compares them.
 */
export const TABS = [
  { labels: [['Day'], ['Week'], ['Month']], room: ['3.65em', '3.65em'] },
  { labels: [['All', 1280], ['Bills', 24], ['Recurring', 312]], room: ['7.93em', '7.93em'], links: true },
  { labels: [['Everything', 128], ['Waiting for a reply', 12], ['Paid'], ['Recurring'], ['Not sent yet', 3]], room: ['12.42em', '8.51em'], links: true },
];

/** One that fits a phone, one whose domain needs its own line, and one longer than any line it gets. */
export const ADDRESSES = [
  ['ana@', 'kairos.tt'],
  ['nadia.ali.k@', 'breadfruitandsons.com'],
  ['accounts.receivable.trinidad@', 'breadfruit-mail.caribbean-holdings.example.com'],
];

const NAME = 'Kairos Software Solutions and Caribbean Holdings Trinidad and Tobago Limited';

/** What stands under the product name in the menu button: a business, one longer than its two lines, and an address. */
export const UNDER = ['Kairos', 'Ramdial and Sons Agricultural Supplies, Hardware and Services Company Limited', ['nadia.ali.k@', 'breadfruitandsons.com']];

export function specimen(word, words) {
  const icon = 'https://cdn.kairossolutionstt.com/ICON%20ONLY';
  const text = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const pieces = (half) => half.split(/(?<=\.)/).map((piece) => `<span class="${piece.length > 12 ? 'kairos-address-long' : ''}">${piece}</span>`).join('<wbr>');
  const address = (halves) => `<span class="kairos-address">${halves.map((half) => `<span class="kairos-address-half">${pieces(half)}</span>`).join('<wbr>')}</span>`;
  const tabs = ({ labels, room, links }) => {
    const [tag, kind, chosen] = links ? ['a', 'link', 'aria-current="page"'] : ['button', 'option', 'aria-pressed="true"'];
    return `<div data-look="tabs" class="kairos-segmented ${links ? 'kairos-segmented--links' : ''}" style="--kairos-segments:${labels.length};--kairos-segment-w:${room[0]};--kairos-segment-word:${room[1]}">${labels
      .map(([label, count], i) => `<${tag} ${links ? 'href="#"' : 'type="button"'} class="kairos-segmented-${kind}" ${i ? '' : chosen}>${label}${count === undefined ? '' : `<span class="kairos-segmented-link-count">${count}</span>`}</${tag}>`)
      .join('')}</div>`;
  };
  const lockup = `<span class="kairos-product-lockup">
      <img class="kairos-lockup kairos-lockup--light" src="${icon}.svg" alt=""><img class="kairos-lockup kairos-lockup--dark" src="${icon}%20-%20DARK.svg" alt="">
      <span class="kairos-product-lockup-rule"></span><span class="kairos-product-name">${text(word)}</span>
    </span>`;
  const button = (under) => `<button type="button" data-look="menu" class="kairos-menu-button"><span class="kairos-menu-face">
      <span class="kairos-menu-product">${lockup}<svg class="kairos-menu-arrow" viewBox="0 0 16 16"><path d="M3 5.5l5 5 5-5"/></svg></span>
      <span class="kairos-menu-line"><span class="kairos-menu-initials">NA</span>${
        typeof under === 'string' ? `<span class="kairos-menu-under kairos-menu-under--name">${text(under)}</span>` : `<span class="kairos-menu-under">${address(under)}</span>`
      }</span></span></button>`;
  // The menu button in the side menu and in a phone's top bar.
  const menus = UNDER.map((under) => `
    <div class="kairos-sidebar-brand" style="width:244px;box-sizing:border-box;margin-bottom:8px">${button(under)}</div>
    <div class="kairos-topbar kairos-topbar--switcher" style="position:static;margin-bottom:8px"><span class="kairos-topbar-brand">${button(under)}</span></div>`).join('');
  // The three places an app names itself, which are three sizes: the side menu, a phone's top bar and the sign-in.
  return `
    <div class="kairos-sidebar-brand" style="width:220px">${lockup}</div>
    <div class="kairos-topbar-brand" style="display:flex;height:56px;align-items:center">${lockup}</div>
    <div class="kairos-auth-header" style="margin:0;padding:8px 0">${lockup}</div>
    ${menus}
    <span class="kairos-overflow-item kairos-app-item" style="max-width:220px"><svg class="kairos-app-item-icon" width="18" height="18" viewBox="0 0 18 18"><path d="M1 1h16v16H1z" fill="currentColor"/></svg><span class="kairos-app-item-name">Kairos Home</span></span>
    <p style="margin:12px 0"><strong>${text(NAME)}</strong></p>
    <div style="display:grid;gap:12px;max-width:340px;margin-bottom:12px">
      <input data-look="field" class="kairos-input-field" value="${words}">
      <select data-look="field" class="kairos-select"><option>${words}</option></select>
      <textarea data-look="field" class="kairos-input-field" rows="2">${words}</textarea>
    </div>
    ${TABS.map(tabs).join('')}
    ${[340, 210, 150].map((width) => `<div data-look="addresses" style="width:${width}px;border:1px dashed currentColor;margin-bottom:12px">${ADDRESSES.map((one) => `<div>${address(one)}</div>`).join('')}</div>`).join('')}`;
}
