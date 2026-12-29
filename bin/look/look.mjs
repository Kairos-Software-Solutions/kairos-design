/**
 * The picture test: opens an app's page in real Chrome, takes pictures of it,
 * and measures the letters you can see.
 *
 * It exists because reading the stylesheet kept passing while the screen was
 * wrong. The product name slipped below the icon three times with a test
 * saying the rule was there. A page's own boxes don't show it either: the
 * letters sit somewhere inside theirs, and only a picture says where.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { openChrome } from './chrome.mjs';
import { ink, readPng } from './png.mjs';
import { specimen } from './specimen.mjs';

/** The most the name's middle may be from the icon's, in the page's own pixels. */
const HALF_PIXEL = 0.5;
const WORDS = 'gjpqy';
const SIZES = [
  { name: 'laptop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
];

/** What runs in the page: where each thing to picture is. */
function find({ mark, word }) {
  const box = (rect) => ({ x: rect.x + scrollX, y: rect.y + scrollY, width: rect.width, height: rect.height });
  const seen = (el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  };
  const letters = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect();
  };
  // In the menu button a line of its own stands under the name. The picture of the name stops before it.
  const clear = (el) => {
    const line = el.closest('.kairos-menu-button')?.querySelector('.kairos-menu-line');
    return line ? { until: line.getBoundingClientRect().top + scrollY } : {};
  };
  const names = [];
  for (const el of document.querySelectorAll(word)) {
    if (!seen(el)) continue;
    let near = el.parentElement;
    let icon;
    while (near && !icon) {
      icon = [...near.querySelectorAll(mark)].find(seen);
      near = near.parentElement;
    }
    // A name under its icon (webmail's rail) isn't meant to be level with it.
    if (icon && letters(el).top < icon.getBoundingClientRect().bottom) names.push({ text: `${el.textContent.trim()} at ${parseFloat(getComputedStyle(el).fontSize)}px`, icon: box(icon.getBoundingClientRect()), word: box(letters(el)), ...clear(el) });
  }
  const tabs = [...document.querySelectorAll('.kairos-segmented')].filter(seen).map((group) => {
    const outer = group.getBoundingClientRect();
    return {
      text: [...group.children].map((tab) => tab.innerText.replace(/\s+/g, ' ').trim()).join(' | '),
      widths: [...group.children].map((tab) => tab.getBoundingClientRect().width),
      cut: [...group.children]
        .filter((tab) => {
          const [a, b] = [letters(tab), tab.getBoundingClientRect()];
          return a.left < b.left - 0.5 || a.right > b.right + 0.5 || a.top < b.top - 0.5 || a.bottom > b.bottom + 0.5;
        })
        .map((tab) => tab.innerText.trim()),
      off: outer.right > innerWidth + 0.5 || outer.left < -0.5,
    };
  });
  const addresses = [...document.querySelectorAll('[data-look="addresses"] .kairos-address')].map((el) => {
    const room = el.closest('[data-look]').getBoundingClientRect();
    return {
      text: el.textContent,
      room: Math.round(room.width),
      // Only a piece wider than the whole line may break.
      broken: [...el.querySelectorAll('.kairos-address-half > span')].filter((piece) => {
        const range = document.createRange();
        range.selectNodeContents(piece);
        const lines = [...range.getClientRects()];
        return new Set(lines.map((line) => Math.round(line.top))).size > 1 && lines.reduce((sum, line) => sum + line.width, 0) <= room.width;
      }).map((piece) => piece.textContent),
      out: letters(el).right > room.right + 0.5,
    };
  });
  const menus = [...document.querySelectorAll('.kairos-menu-button')].filter(seen).map((button) => {
    const [under, initials, icon, rule] = ['.kairos-menu-under', '.kairos-menu-initials', mark, '.kairos-product-lockup-rule'].map((one) => [...button.querySelectorAll(one)].find(seen));
    const room = button.getBoundingClientRect();
    const [a, b, c] = [under, initials, icon].map((el) => el.getBoundingClientRect());
    const lines = Math.round(a.height / parseFloat(getComputedStyle(under).lineHeight));
    const wrong = [];
    const near = (x, y) => Math.abs(x - y) <= 0.5;
    if (under.matches('.kairos-menu-under--name') && lines > 2) wrong.push(`the business takes ${lines} lines`);
    if (under.scrollWidth > under.clientWidth + 1 || a.right > room.right + 0.5) wrong.push('the line under the name is cut at the side');
    if (!under.matches('.kairos-menu-under--name') && letters(under).bottom > room.bottom + 0.5) wrong.push('the address is cut');
    if (!near(b.left, c.left) || !near(b.right, c.right)) wrong.push('the initials are not as wide as the icon over them');
    if (rule && !near(a.left, rule.getBoundingClientRect().left)) wrong.push(`the line under the name starts ${(a.left - rule.getBoundingClientRect().left).toFixed(1)}px from the rule over it`);
    // As wide as it could be on one line, and no more than the screen gives it.
    const free = under.cloneNode(true);
    free.style.cssText = 'position:absolute;display:block;width:max-content';
    under.parentElement.append(free);
    const [wanted, bar] = [free.getBoundingClientRect().width, button.closest('.kairos-topbar')?.getBoundingClientRect().width];
    free.remove();
    if (bar && lines > 1 && wanted + a.left - room.left < bar - 32) wrong.push('the line under the name wraps although there is room');
    if (room.height < 44) wrong.push(`it is ${room.height.toFixed(0)}px tall, less than a finger`);
    if (room.right > button.parentElement.getBoundingClientRect().right + 0.5 || room.right > innerWidth + 0.5) wrong.push('it runs out of its bar');
    return { text: under.textContent.trim(), lines, height: room.height, wrong };
  });
  const fields = [...document.querySelectorAll('[data-look="field"]')].map((el) => ({ kind: el.tagName.toLowerCase(), box: box(el.getBoundingClientRect()) }));
  return { names, menus, tabs, addresses, fields };
}

/** The same word, in the same type, in a box that can't cut it. Drawn over the field, so the ground is the same. */
function beside(index) {
  const field = document.querySelectorAll('[data-look="field"]')[index];
  const style = getComputedStyle(field);
  const free = document.createElement('div');
  free.id = 'kairos-look-free';
  const rect = field.getBoundingClientRect();
  free.textContent = field.value;
  Object.assign(free.style, {
    position: 'absolute', zIndex: 2147483647, left: `${rect.x + scrollX}px`, top: `${rect.y + scrollY}px`, padding: '20px 40px', overflow: 'visible',
    background: style.backgroundColor, color: style.color, font: style.font, letterSpacing: style.letterSpacing, lineHeight: '2',
  });
  document.body.append(free);
  const at = free.getBoundingClientRect();
  return { x: at.x + scrollX, y: at.y + scrollY, width: at.width, height: at.height };
}

export async function look(address, { name = 'Kairos', out, mark = '.kairos-lockup, .kairos-app-item-icon', word = '.kairos-product-name, .kairos-app-item-name', within, parts } = {}) {
  const folder = out && resolve(out);
  if (folder) mkdirSync(folder, { recursive: true });
  const chrome = await openChrome();
  const lines = [];
  const say = (ok, where, what) => lines.push({ ok, where, what });

  try {
    await Promise.all(SIZES.flatMap((size) => ['light', 'dark'].map(async (theme) => {
      const page = await chrome.page();
      const { tell, run } = page;
      const metrics = (scale) => tell('Emulation.setDeviceMetricsOverride', { width: size.width, height: size.height, deviceScaleFactor: scale, mobile: size.name === 'phone' });
      const shot = async ({ x, y, width, height }, grow = 0, until = Infinity) => {
        const [left, top] = [Math.floor(x), Math.floor(y - grow)];
        const clip = { x: left, y: top, width: Math.ceil(x + width) - left, height: Math.min(Math.ceil(y + height + grow), Math.floor(until)) - top, scale: 1 };
        const { data } = await tell('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true });
        return { file: Buffer.from(data, 'base64'), top };
      };
      const edges = async (rect, scale, grow, until) => {
        const { file, top } = await shot(rect, grow, until);
        const found = ink(readPng(file));
        return found && { top: top + found.top / scale, bottom: top + found.bottom / scale, amount: found.amount / scale ** 2 };
      };

      await metrics(2);
      await tell('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      // The parts below are added by this test, which the page's own rules for scripts and styles would refuse.
      await tell('Page.setBypassCSP', { enabled: true });
      await page.open(address);
      const ready = `(async () => {
        document.documentElement.dataset.theme = '${theme}';
        await document.fonts.ready;
        await Promise.all([...document.images].map((img) => img.complete || new Promise((done) => { img.onload = img.onerror = done; setTimeout(done, 8000); })));
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      })()`;
      await run(ready);

      // The numbers would be another font's.
      const lost = await run(`(() => {
        const failed = [...document.fonts].filter((face) => face.status === 'error').map((face) => face.family.replace(/["']/g, ''));
        const el = document.querySelector(${JSON.stringify(word)});
        const wanted = el && getComputedStyle(el).fontFamily.split(',')[0].trim().replace(/["']/g, '');
        return failed.includes(wanted) ? wanted : '';
      })()`);
      if (lost) say(false, `${size.name} ${theme}`, `The font ${lost} didn't load`);

      const names = async (part) => {
        for (const scale of [1, 2, 3]) {
          await metrics(scale);
          await run(ready);
          for (const one of (await run(`(${find})(${JSON.stringify({ mark, word })})`)).names) {
            const where = `${size.name} ${theme} ${scale}x`;
            const icon = await edges(one.icon, scale, 2, one.until);
            const letters = await edges(one.word, scale, 4, one.until);
            if (!icon || !letters) {
              say(false, where, `${one.text}: ${icon ? 'the name' : 'the icon'} isn't in the picture (${part})`);
              continue;
            }
            const low = (letters.top + letters.bottom - icon.top - icon.bottom) / 2;
            say(Math.abs(low) <= HALF_PIXEL + 0.005, where, `${one.text} is ${Math.abs(low).toFixed(2)}px ${low < 0 ? 'above' : 'below'} the icon's middle (${part})`);
          }
        }
      };

      await names("the page's own");
      if (folder) writeFileSync(join(folder, `${size.name}-${theme}-page.png`), (await shot({ x: 0, y: 0, width: size.width, height: size.height })).file);
      if (await run(`Boolean(document.querySelector(${JSON.stringify(word)}) || [...document.styleSheets].length)`) === false) say(false, `${size.name} ${theme}`, 'The page has no styles.');

      if (parts === 'none') {
        await page.close();
        return;
      }
      await run(`(() => {
        const home = ${within ? `document.querySelector(${JSON.stringify(within)})` : 'null'} ?? document.querySelector(${JSON.stringify(word)})?.closest('[class*="-app"], main')?.parentElement ?? document.body;
        const sheet = document.createElement('div');
        sheet.id = 'kairos-look';
        sheet.innerHTML = ${JSON.stringify(specimen(name, WORDS))};
        for (const other of document.body.children) if (!other.contains(home)) other.style.display = 'none';
        for (const other of home.children) other.style.display = 'none';
        sheet.style.cssText = 'padding:16px;width:100%;min-height:100vh;box-sizing:border-box;background:var(--kairos-card, Canvas);color:var(--kairos-text, CanvasText)';
        home.append(sheet);
        scrollTo(0, 0);
      })()`);
      await names('drawn on it');

      await metrics(3);
      await run(ready);
      const found = await run(`(${find})(${JSON.stringify({ mark, word })})`);
      const where = `${size.name} ${theme}`;
      for (const [index, field] of found.fields.entries()) {
        const border = 3;
        // A select's arrow and a text box's corner are drawings too: the word is at the start.
        const inside = await edges({ x: field.box.x + border, y: field.box.y + border, width: 80, height: Math.min(field.box.height - 2 * border, 60) }, 3, 0);
        const wide = await run(`(${beside})(${index})`);
        const free = await edges({ x: wide.x + 2, y: wide.y + 2, width: wide.width - 4, height: wide.height - 5 }, 3, 0);
        await run(`document.getElementById('kairos-look-free').remove()`);
        const [a, b] = [inside.bottom - inside.top, free.bottom - free.top];
        const drawn = inside.amount / free.amount;
        say(Math.abs(a - b) <= 0.34 && Math.abs(drawn - 1) < 0.03, where, `"${WORDS}" is ${a.toFixed(2)}px tall in a ${field.kind} and ${b.toFixed(2)}px outside it, ${Math.round(drawn * 100)}% of it drawn`);
      }
      for (const one of found.menus) say(!one.wrong.length, where, `The menu button with ${one.text}: ${one.wrong.join(', ') || `${one.lines} ${one.lines === 1 ? 'line' : 'lines'} under the name, ${one.height.toFixed(0)}px tall`}`);
      for (const group of found.tabs) {
        const [least, most] = [Math.min(...group.widths), Math.max(...group.widths)];
        say(most - least <= HALF_PIXEL, where, `Tabs ${group.text}: ${least === most ? `all ${most.toFixed(1)}px` : `${least.toFixed(1)}px to ${most.toFixed(1)}px`} wide`);
        if (group.cut.length) say(false, where, `Tabs ${group.text}: words don't fit in ${group.cut.join(', ')}`);
        if (group.off) say(false, where, `Tabs ${group.text}: run off the screen`);
      }
      for (const one of found.addresses) {
        const wrong = one.out ? 'runs out of it' : one.broken.length ? `breaks inside "${one.broken.join('", "')}"` : '';
        say(!wrong, where, `${one.text} in ${one.room}px ${wrong || 'breaks only after the @ or a dot'}`);
      }
      if (folder) {
        const tall = await run('document.getElementById("kairos-look").scrollHeight');
        writeFileSync(join(folder, `${size.name}-${theme}-parts-3x.png`), (await shot({ x: 0, y: 0, width: Math.min(size.width, 720), height: tall })).file);
      }
      await page.close();
    })));
  } finally {
    await chrome.close();
  }
  if (!lines.length) say(false, 'every size', 'No product name beside an icon on this page');
  return lines;
}

const HELP = `kairos-design look <address> [options]

  Opens an app's page in real Chrome, on a laptop and a phone, light and dark,
  and measures a picture of it: the product name against the icon, "gjpqy" in
  a field, the widths of tabs, how an address wraps, and the menu button with
  a second line under the name. Any page will do that needs no sign-in, such as
  the app's signed-out page.

  --name <word>      the app's product name (Books)
  --out <folder>     keep the pictures here
  --mark <selector>  the icon, in an app that draws its own (webmail)
  --word <selector>  the product name, in an app that draws its own
  --parts none       measure only what is on the page, in an app without kairos.css (webmail)
  --within <selector> the element that holds the app, when its rules start with one
`;

export async function lookCommand(args) {
  const address = args._[1];
  if (!address) {
    console.log(HELP);
    return 2;
  }
  const lines = await look(address, args);
  lines.sort((a, b) => a.where.localeCompare(b.where));
  for (const { ok, where, what } of lines) console.log(`${ok ? 'ok   ' : 'WRONG'} ${where.padEnd(16)} ${what}`);
  const wrong = lines.filter(({ ok }) => !ok).length;
  console.log(wrong ? `\n${wrong} of ${lines.length} are wrong.` : `\nAll ${lines.length} are right.`);
  return wrong ? 1 : 0;
}
