/** A Chrome screenshot (8-bit, not interlaced) as rows of RGB, with nothing to install. */
import { inflateSync } from 'node:zlib';

export function readPng(file) {
  let at = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  const parts = [];
  while (at < file.length) {
    const size = file.readUInt32BE(at);
    const kind = file.toString('latin1', at + 4, at + 8);
    const body = file.subarray(at + 8, at + 8 + size);
    if (kind === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      channels = { 2: 3, 6: 4 }[body[9]];
      if (body[8] !== 8 || !channels || body[12]) throw new Error('Not a picture this can read.');
    }
    if (kind === 'IDAT') parts.push(body);
    at += size + 12;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * channels;
  const data = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? data[y * stride + x - channels] : 0;
      const up = y ? data[(y - 1) * stride + x] : 0;
      const corner = y && x >= channels ? data[(y - 1) * stride + x - channels] : 0;
      let guess = 0;
      if (filter === 1) guess = left;
      else if (filter === 2) guess = up;
      else if (filter === 3) guess = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - corner;
        const [a, b, c] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
        guess = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      data[y * stride + x] = (raw[y * (stride + 1) + 1 + x] + guess) & 255;
    }
  }
  return { width, height, at: (x, y) => { const i = y * stride + x * channels; return [data[i], data[i + 1], data[i + 2]]; } };
}

/**
 * Where the drawing in a picture starts and ends, in the picture's own pixels.
 *
 * The background is the top left corner. An edge row that is only partly
 * covered counts for the part it covers, so a letter that ends between two
 * pixels is measured between them and not rounded to one.
 */
export function ink(picture) {
  const ground = picture.at(0, 0);
  const gap = (x, y) => Math.max(...picture.at(x, y).map((v, i) => Math.abs(v - ground[i])));
  const rows = [];
  let most = 0;
  let amount = 0;
  for (let y = 0; y < picture.height; y += 1) {
    let row = 0;
    for (let x = 0; x < picture.width; x += 1) {
      const d = gap(x, y);
      row = Math.max(row, d);
      amount += d;
    }
    rows.push(row);
    most = Math.max(most, row);
  }
  if (most < 40) return null;
  const share = rows.map((row) => row / most);
  const first = share.findIndex((v) => v > 0.12);
  const end = share.findLastIndex((v) => v > 0.12);
  return { top: first + 1 - share[first], bottom: end + share[end], amount: amount / most };
}
