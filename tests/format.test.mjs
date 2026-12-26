/**
 * The formatters ship as TypeScript, so the test strips the type annotations
 * rather than adding a build step to a repo whose whole point is not needing
 * one. Everything under test is plain runtime logic; the types are for the
 * consuming app's compiler, not for these assertions.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Load a .ts module by stripping types with Node's own type-stripping. */
async function load(name) {
  const source = readFileSync(join(ROOT, 'dist', 'format', `${name}.ts`), 'utf8');
  const dir = mkdtempSync(join(tmpdir(), 'kairos-fmt-'));
  const path = join(dir, `${name}.mts`);
  writeFileSync(path, source);
  return import(path);
}

test('money', async (t) => {
  const m = await load('money');

  await t.test('writes the symbol with no space, and never a bare dollar sign', () => {
    assert.equal(m.formatMoney(1234.5), 'TT$1,234.50');
    assert.equal(m.formatMoney('1234.5'), 'TT$1,234.50');
    assert.equal(m.formatMoney(1234.5, 'USD'), 'US$1,234.50');
    assert.equal(m.formatMoney(1234.5, ' usd '), 'US$1,234.50');
    assert.equal(m.formatMoney(0), 'TT$0.00');
    assert.equal(m.formatMoney(1234567890.12), 'TT$1,234,567,890.12');
    assert.throws(() => m.formatMoney(Number.NaN), /Invalid monetary amount/);
    assert.throws(() => m.formatMoney(1, 'TT'), /three-letter ISO code/);
  });

  await t.test('writes the code, with a non-breaking space, when asked', () => {
    const code = { style: 'code' };
    assert.equal(m.formatMoney(1234.5, 'TTD', code), 'TTD\u00a01,234.50');
    assert.equal(m.formatMoney(1234.5, 'USD', code), 'USD\u00a01,234.50');
    assert.equal(m.formatMoney(0, 'TTD', code), 'TTD\u00a00.00');
    assert.equal(m.formatMoney(1234.5, 'JPY', code), 'JPY\u00a01,235');
    assert.equal(m.formatMinor(123450, 'TTD', code), 'TTD\u00a01,234.50');
    assert.equal(m.formatSourceMoney('1234.5', 'USD', code), 'USD\u00a01,234.50');
  });

  await t.test('a negative takes the true minus on a screen and a hyphen beside a code', () => {
    assert.equal(m.formatMoney(-1234.5), '\u2212TT$1,234.50');
    assert.equal(m.formatMoney(-1234.5, 'BBD'), '\u2212BBD\u00a01,234.50');
    assert.equal(m.formatMoney(-1234.5, 'TTD', { style: 'code' }), '-TTD\u00a01,234.50');
    assert.equal(m.formatMinor(-1), '\u2212TT$0.01');
    assert.equal(m.formatMinor(-1, 'TTD', { style: 'code' }), '-TTD\u00a00.01');
  });

  await t.test('nothing is not negative', () => {
    assert.equal(m.formatMoney(-0), 'TT$0.00');
    assert.equal(m.formatMoney(-0.004), 'TT$0.00');
    assert.equal(m.formatMoney(-0.004, 'TTD', { style: 'code' }), 'TTD\u00a00.00');
    assert.equal(m.formatSourceMoney('-0.00'), 'TT$0.00');
    assert.equal(m.formatMoney(-0.004, 'TTD', { unitPrice: true }), '\u2212TT$0.004');
  });

  await t.test('a unit price keeps its places past the cent, up to six', () => {
    const unit = { unitPrice: true };
    assert.equal(m.formatMoney(0.005, 'TTD', unit), 'TT$0.005');
    assert.equal(m.formatMoney('0.0825', 'TTD', unit), 'TT$0.0825');
    assert.equal(m.formatMoney(0.000001, 'USD', unit), 'US$0.000001');
    assert.equal(m.formatMoney(0.0000014, 'TTD', unit), 'TT$0.000001');
    assert.equal(m.formatMoney(5, 'TTD', unit), 'TT$5.00');
    assert.equal(m.formatMoney(1234.5, 'TTD', unit), 'TT$1,234.50');
    assert.equal(m.formatMoney(0.5, 'JPY', unit), 'JP¥0.5');
    assert.equal(m.formatMoney(0.005, 'TTD', { unitPrice: true, style: 'code' }), 'TTD\u00a00.005');
    assert.equal(m.formatMoney(0.005), 'TT$0.01', 'an amount still rounds to the cent');
  });

  await t.test('other currencies print the symbol Commerce prints, or their code', () => {
    const shown = { CAD: 'CA$', EUR: '€', GBP: '£', AUD: 'A$', NZD: 'NZ$', XCD: 'EC$', HKD: 'HK$', INR: '₹', CNY: 'CN¥' };
    for (const [code, symbol] of Object.entries(shown)) assert.equal(m.formatMoney(1234.5, code), `${symbol}1,234.50`);
    for (const code of ['BBD', 'JMD', 'GYD', 'CHF', 'XYZ']) assert.equal(m.formatMoney(1234.5, code), `${code}\u00a01,234.50`);
    for (const code of Intl.supportedValuesOf('currency')) assert.doesNotMatch(m.formatMoney(1, code), /^\$/, code);
  });

  await t.test('a currency with no decimals, and one with three', () => {
    assert.equal(m.formatMoney(1234, 'JPY'), 'JP¥1,234');
    assert.equal(m.formatMinor(1234, 'JPY'), 'JP¥1,234');
    assert.equal(m.formatSourceMoney('0', 'JPY'), 'JP¥0');
    assert.equal(m.formatMoney(1234.5, 'KWD'), 'KWD\u00a01,234.500');
    // Printing KWD is safe. Computing in it still needs a row in MINOR_UNITS.
    assert.throws(() => m.formatMinor(1234500, 'KWD'), /no minor-unit entry/);
    assert.throws(() => m.formatSourceMoney('1', 'KWD'), /no minor-unit entry/);
  });

  await t.test('formats source decimals exactly without Number rounding', () => {
    assert.equal(m.formatSourceMoney('999999999999999.999999'), 'TT$999,999,999,999,999.999999');
    assert.equal(m.formatSourceMoney('1.000001'), 'TT$1.000001');
    assert.equal(m.formatSourceMoney('-1.2', 'USD'), '\u2212US$1.20');
    assert.equal(m.formatSourceMoney('-1.2', 'USD', { style: 'code' }), '-USD\u00a01.20');
    assert.throws(() => m.formatSourceMoney('Infinity'), /Invalid monetary amount/);
    assert.throws(() => m.formatSourceMoney('1e3'), /Invalid monetary amount/);
    assert.throws(() => m.formatSourceMoney('1.1234567'), /Invalid monetary amount/);
    assert.throws(() => m.formatSourceMoney('1', 'XYZ'), /no minor-unit entry/);
  });

  await t.test('holds exact amounts in minor units', () => {
    assert.equal(m.toMinor('8500.00'), 850000);
    assert.equal(m.toMinor('0.01'), 1);
    assert.equal(m.toMinor(0.1) + m.toMinor(0.2), m.toMinor('0.30'), 'no float drift');
    assert.equal(m.fromMinor(850000), 8500);
  });

  await t.test('respects a currency with no minor units', () => {
    assert.equal(m.toMinor('500', 'JPY'), 500);
    assert.throws(() => m.toMinor('500.50', 'JPY'), /more than 0 decimal places/);
  });

  await t.test('refuses a currency it has no minor-unit entry for', () => {
    assert.throws(() => m.toMinor('10', 'XYZ'), /no minor-unit entry/);
    assert.throws(() => m.toMinor('10', 'TT'), /three-letter ISO code/);
  });

  await t.test('refuses more precision than the currency has', () => {
    assert.throws(() => m.toMinor('1.005'), /more than 2 decimal places/);
  });

  await t.test('toMinorOrNull refuses without throwing at a boundary', () => {
    assert.equal(m.toMinorOrNull('1,000'), null, 'the thousands format the app displays');
    assert.equal(m.toMinorOrNull('abc'), null);
    assert.equal(m.toMinorOrNull(null), null);
    assert.equal(m.toMinorOrNull('250'), 25000);
  });

  await t.test('a filter bound reports its own error rather than vanishing', () => {
    assert.deepEqual(m.parseAmountFilter(''), { value: null, error: null });
    assert.deepEqual(m.parseAmountFilter('250'), { value: 250, error: null });

    const bad = m.parseAmountFilter('m');
    assert.equal(bad.value, null);
    assert.match(bad.error, /Enter an amount/, 'the field can say this');
  });

  await t.test('formatMinor goes straight from storage to screen', () => {
    assert.equal(m.formatMinor(850000), 'TT$8,500.00');
  });
});

test('dates', async (t) => {
  const d = await load('dates');

  await t.test('names the month, so no reader can transpose it', () => {
    assert.equal(d.formatDate('2026-08-01'), '1 Aug 2026');
    assert.equal(d.formatDate('2026-01-08'), '8 Jan 2026');
  });

  await t.test('abbreviates September to three letters like every other month', () => {
    assert.equal(d.formatDate('2026-09-15'), '15 Sep 2026');
  });

  await t.test('renders a naive timestamp as the wall clock it states', () => {
    // Parsed as UTC and shifted, 2027-02-13 00:00:00 renders as the evening of
    // the 12th — a day earlier than the schedule it describes.
    assert.equal(d.formatDate('2027-02-13 00:00:00'), '13 Feb 2027');
  });

  await t.test('renders a zoned timestamp in the business time zone', () => {
    // 01:30 UTC is still the previous evening in Port of Spain.
    assert.equal(d.formatDate('2026-08-02T01:30:00Z'), '1 Aug 2026');
  });

  await t.test('formats a time and a date-and-time', () => {
    assert.equal(d.formatDateTime('2026-08-24T18:03:00Z'), '24 Aug 2026, 2:03 pm');
    assert.equal(d.formatTime('2026-08-24T18:03:00Z'), '2:03 pm');
  });

  await t.test('says the day with no leading zero, and am and pm in lower case', () => {
    assert.equal(d.formatDate('2026-12-03'), '3 Dec 2026');
    assert.equal(d.formatDateTime('2026-12-03T18:58:00Z'), '3 Dec 2026, 2:58 pm');
    assert.equal(d.formatDateTime('2026-12-03T13:05:00Z'), '3 Dec 2026, 9:05 am');
    assert.equal(d.formatDateAtTime('2026-11-26T03:00:00Z'), '25 Nov 2026 at 11:00 pm');
  });

  await t.test('midnight in Port of Spain, and the turn of the year', () => {
    assert.equal(d.formatDateTime('2027-01-01T03:59:59Z'), '31 Dec 2026, 11:59 pm');
    assert.equal(d.formatDateTime('2027-01-01T04:00:00Z'), '1 Jan 2027, 12:00 am');
    assert.equal(d.formatTime('2027-01-01T16:00:00Z'), '12:00 pm');
    assert.equal(d.formatDateRange('2026-12-29', '2027-01-05'), '29 Dec 2026 – 5 Jan 2027');
  });

  await t.test('a business in another zone reads its own clock', () => {
    assert.equal(d.formatDateTime('2027-01-01T03:30:00Z', 'Europe/London'), '1 Jan 2027, 3:30 am');
    assert.equal(d.formatDateTime('2026-08-24T03:30:00Z', 'America/New_York'), '23 Aug 2026, 11:30 pm');
    assert.equal(d.formatDate('2026-12-03', 'Pacific/Auckland'), '3 Dec 2026', 'a calendar date does not move');
    assert.equal(d.formatDateTime('2027-01-01T03:30:00Z', 'Not/AZone'), '31 Dec 2026, 11:30 pm', 'the default zone, not the machine\'s');
  });

  await t.test('reads the microseconds Frappe writes as the same wall clock', () => {
    assert.equal(d.formatDateTime('2026-11-19 14:53:12.345678'), '19 Nov 2026, 2:53 pm');
  });

  await t.test('epoch seconds must say so', () => {
    assert.equal(d.formatDate(d.fromSeconds(1787788800)), d.formatDate(1787788800 * 1000));
  });

  await t.test('a range collapses when both ends are the same day', () => {
    assert.equal(d.formatDateRange('2026-08-24', '2026-08-31'), '24 Aug 2026 – 31 Aug 2026');
    assert.equal(d.formatDateRange('2026-08-24', '2026-08-24'), '24 Aug 2026');
  });

  await t.test('returns null rather than a plausible wrong date', () => {
    assert.equal(d.formatDate('not a date'), null);
    assert.equal(d.formatDate(''), null);
    assert.equal(d.formatDate(Number.NaN), null);
    for (const f of [d.formatDate, d.formatDateTime, d.formatDateAtTime, d.formatTime]) {
      assert.equal(f(null), null);
      assert.equal(f(undefined), null);
    }
  });

  await t.test('the date-input hint restates what the native picker holds', () => {
    assert.equal(d.dateInputHint('2026-08-01'), '1 Aug 2026');
    assert.equal(d.dateInputHint(''), '', 'an unfilled filter has nothing to restate');
    assert.equal(d.dateInputHint(null), '');
  });
});

/**
 * The same arguments print the same text wherever the code runs. Each case is
 * a fresh process, because Node reads its zone and language once.
 */
test('the text does not follow the machine', () => {
  const script = `
    const m = await import(${JSON.stringify(pathToFileURL(join(ROOT, 'dist/format/money.ts')).href)});
    const d = await import(${JSON.stringify(pathToFileURL(join(ROOT, 'dist/format/dates.ts')).href)});
    process.stdout.write(JSON.stringify([
      m.formatMoney(-1234.5), m.formatMoney(1234.5, 'USD'), m.formatMoney(1234.5, 'JPY'),
      d.formatDateTime('2026-03-08 02:30:00'), d.formatDate('2026-08-01'), d.formatDateTime('2027-01-01T03:59:00Z'),
    ]));`;
  const expected = ['−TT$1,234.50', 'US$1,234.50', 'JP¥1,235', '8 Mar 2026, 2:30 am', '1 Aug 2026', '31 Dec 2026, 11:59 pm'];
  // 02:30 on 8 March 2026 does not exist in New York, where the clocks skip it.
  for (const [TZ, LANG] of [['UTC', 'en_US.UTF-8'], ['America/New_York', 'de_DE.UTF-8'], ['Pacific/Auckland', 'ar_EG.UTF-8'], ['Asia/Kolkata', 'th_TH.UTF-8']]) {
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      encoding: 'utf8',
      env: { ...process.env, TZ, LANG, LC_ALL: LANG },
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    assert.deepEqual(JSON.parse(out), expected, `${TZ}, ${LANG}`);
  }
});
