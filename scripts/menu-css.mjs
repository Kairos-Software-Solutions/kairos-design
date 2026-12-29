/**
 * Writes `dist/menu.css`: what webmail needs to draw the Kairos menu, cut out of `kairos.css` between its `menu.css` marks.
 *
 *   node scripts/menu-css.mjs
 *
 * Webmail isn't a React app and can't take the whole of `kairos.css`, which would restyle Roundcube. `tests/kairos-menu.test.mjs`
 * fails when this file is behind.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HEAD = `/* The Kairos menu alone, for an app without kairos.css (webmail). It needs tokens.css first, and \`data-theme\` on the page or around the menu.
   Made from kairos.css by scripts/menu-css.mjs. Don't edit it. */

`;
/** The guard for reduced motion, which kairos.css has once for every part. */
const FOOT = `
@media (prefers-reduced-motion: reduce) {
  [class*='kairos-menu-'] {
    animation-duration: var(--kairos-duration-none) !important;
    transition-duration: var(--kairos-duration-none) !important;
  }
}
`;
/** From the shared list at the top of kairos.css. */
const EASE = `.kairos-menu-button,
.kairos-menu-row,
.kairos-menu-close {
  transition-property: var(--kairos-state-properties);
  transition-duration: var(--kairos-duration);
  transition-timing-function: var(--kairos-ease);
}
`;

export function menuCss(kairos) {
  const parts = [...kairos.matchAll(/\/\* menu\.css: from here \*\/\n([\s\S]*?)\/\* menu\.css: to here \*\//g)].map((found) => found[1].trim());
  return `${HEAD}${EASE}\n${parts.join('\n\n')}\n${FOOT}`;
}

const dist = new URL('../dist/', import.meta.url);
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(new URL('menu.css', dist), menuCss(readFileSync(new URL('kairos.css', dist), 'utf8')));
