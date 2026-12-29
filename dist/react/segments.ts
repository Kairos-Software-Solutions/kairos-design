import type { CSSProperties } from 'react';

/**
 * How much room a segmented control needs, for the stylesheet.
 *
 * Every segment is as wide as the longest label, so the control has to know
 * that width to choose between one row and several, and CSS can't ask for it.
 * This works it out from the letters, a little on the wide side: the segments
 * are equal whatever it says, and it only decides when the row wraps.
 *
 * `Segmented` calls it. A control an app draws itself, such as one made of
 * links, spreads it on the `kairos-segmented` element:
 *
 *   <nav className="kairos-segmented" style={segmentStyle(tabs.map((t) => [t.label, t.count]))}>
 */
export function segmentStyle(labels: Array<string | Array<string | number | null | undefined>>): CSSProperties {
  const all = labels.map((label) => [label].flat().filter((part) => part !== undefined && part !== null).map(String));
  // Half a letter stands between a label and its number, and the number never leaves the label's side.
  const count = (parts: string[]) => parts.slice(1).reduce((sum, part) => sum + 0.5 + width(part), 0);
  const line = all.map((parts) => width(parts[0] ?? '') + count(parts));
  const word = all.map((parts) => Math.max(...(parts[0] ?? '').split(/\s+/).map(width)) + count(parts));
  return {
    '--kairos-segments': labels.length,
    '--kairos-segment-w': `${Math.max(0, ...line).toFixed(2)}em`,
    '--kairos-segment-word': `${Math.max(0, ...word).toFixed(2)}em`,
  } as CSSProperties;
}

/** Epilogue's own letter widths at weight 800, in four sizes, as a share of the type size. */
function width(text: string): number {
  let sum = 0;
  for (const letter of text) {
    if (/[ijlI1 ,.·'’]/.test(letter)) sum += 0.32;
    else if (/[mwMW]/.test(letter)) sum += 0.97;
    else if (/[ACDGHKNOQRUVX]/.test(letter)) sum += 0.76;
    else sum += 0.67;
  }
  return sum;
}
