/**
 * The picture test itself runs in Chrome before a release (`npm run look`).
 * These are the parts of it that need no browser.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { TABS } from '../bin/look/specimen.mjs';
import { ink, readPng } from '../bin/look/png.mjs';
import { segmentStyle } from '../dist/react/segments.ts';

test('the tabs it draws have the room `segmentStyle` gives them', () => {
  for (const { labels, room } of TABS) {
    const style = segmentStyle(labels);
    assert.deepEqual(room, [style['--kairos-segment-w'], style['--kairos-segment-word']], labels.flat().join(' '));
    assert.equal(style['--kairos-segments'], labels.length);
  }
});

test('a number stays beside its label, and only words break', () => {
  assert.equal(segmentStyle([['Not sent yet', 3]])['--kairos-segment-word'], segmentStyle([['sent', 3]])['--kairos-segment-word']);
  assert.equal(segmentStyle(['Paid', ['Paid', undefined]])['--kairos-segment-w'], segmentStyle(['Paid'])['--kairos-segment-w']);
});

/** A picture `width` wide whose rows are each one grey. */
function png(width, rows) {
  const chunk = (kind, body) => {
    const size = Buffer.alloc(4);
    size.writeUInt32BE(body.length);
    return Buffer.concat([size, Buffer.from(kind), body, Buffer.alloc(4)]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(rows.length, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.concat(rows.map((grey) => Buffer.from([0, ...Array(width * 3).fill(grey)])));
  return Buffer.concat([Buffer.alloc(8), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

test('letters that end between two pixels are measured between them', () => {
  assert.equal(ink(readPng(png(4, [255, 255, 255]))), null);
  const found = ink(readPng(png(4, [255, 0, 0, 255])));
  assert.deepEqual([found.top, found.bottom], [1, 3]);
  const half = ink(readPng(png(4, [255, 127.5, 0, 0, 255])));
  assert.ok(Math.abs(half.top - 1.5) < 0.01, `${half.top}`);
});
