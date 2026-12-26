/**
 * One date format for every Kairos app.
 *
 * `3 Dec 2026` and `3 Dec 2026, 2:58 pm`: the day as it is said, with no
 * leading zero, and am or pm in lower case.
 *
 * `money.ts` beside it is the model: one module, and `TT$8,800.00` reads the
 * same on every screen. Dates had no equivalent, and drifted to five formats — ISO on
 * list screens, `24 Aug 2026, 2:03 pm` on exports and notifications,
 * `24/08/2026, 2:14:15 pm` in a report footer, a bare `06:07 PM` on documents,
 * and `08/01/2026` from native date inputs following the browser locale.
 *
 * The last one is not a tidiness problem. In Trinidad and Tobago `08/01/2026`
 * reads as 8 January and means 1 August, and on a screen that drives
 * accounting figures that is commercial risk — the same risk a bare `$` runs
 * between TTD and USD. `24 Aug 2026` names its month, so it reads the same way
 * to every reader whatever their locale is set to.
 *
 * Everything here formats in the business's own time zone. A timestamp
 * rendered on the server otherwise carries the server's zone, and a payment
 * received at 9pm in Trinidad shows up dated the next day.
 */

export const BUSINESS_TIME_ZONE = 'America/Port_of_Spain';

/**
 * What a caller has in hand: a `Date`, an ISO or `YYYY-MM-DD` string from
 * Invoice Ninja, or epoch milliseconds. Epoch *seconds* are common in this
 * codebase and are not accepted here, because the two are indistinguishable at
 * the type level and a seconds value read as milliseconds silently renders
 * January 1970. Use `fromSeconds` to say which one you have.
 */
export type DateInput = Date | string | number;

/** Invoice Ninja and Paykit's own tables both hand out epoch seconds. */
export function fromSeconds(seconds: number): Date {
  return new Date(seconds * 1000);
}

/**
 * A date or timestamp that names no zone — `2026-08-01` or
 * `2027-02-13 00:00:00`, both of which Invoice Ninja returns, and
 * `2026-11-19 14:53:12.345678`, which Frappe writes. It already
 * states the business's own wall clock, so converting it to a zone moves it:
 * parsed as UTC and shifted to Port of Spain, `2027-02-13 00:00:00` renders as
 * the evening of 12 February, a day earlier than the schedule it describes.
 */
const NAIVE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/;

function toDate(value: DateInput | null | undefined): { date: Date; zoned: boolean } | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : { date: value, zoned: true };
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? { date: new Date(value), zoned: true } : null;
  }
  const trimmed = value.trim();
  if (!trimmed) return null;

  // Built from its own components, as UTC, and read back as UTC by `partsOf`.
  // `new Date(text)` reads the two naive forms in two different zones, which
  // once printed an invoice's due date a day early in Port of Spain. The
  // machine's own zone is no better: a server in a country that moves its
  // clocks has an hour each spring that does not exist, and would print
  // another one for it.
  const naive = NAIVE.exec(trimmed);
  if (naive) {
    const [, y, mo, d, hh = '0', mm = '0', ss = '0'] = naive;
    const date = new Date(Date.UTC(+y, +mo - 1, +d, +hh, +mm, +ss));
    // `Date.UTC(99, ...)` means 1999. Four-digit years below 100 are not real
    // here, but the remapping is silent, so it is closed off.
    if (+y < 100) date.setUTCFullYear(+y);
    return Number.isNaN(date.getTime()) ? null : { date, zoned: false };
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return { date: parsed, zoned: true };
}

/**
 * Written down rather than asked of `Intl`: `en-GB` abbreviates September to
 * four letters where every other month takes three, and which space it puts
 * before `pm` depends on the runtime's version.
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function clockIn(timeZone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    calendar: 'gregory',
    numberingSystem: 'latn',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

/** The day and the time a value states on the business's clock, in words. */
function partsOf(value: DateInput | null | undefined, timeZone: string): { day: string; time: string } | null {
  const parsed = toDate(value);
  if (!parsed) return null;
  let clock: Intl.DateTimeFormat;
  try {
    // A naive value was read as UTC, so read back as UTC it prints the wall
    // clock it states.
    clock = clockIn(parsed.zoned ? timeZone : 'UTC');
  } catch {
    // A zone this runtime does not know. The default, never the machine's own.
    clock = clockIn(BUSINESS_TIME_ZONE);
  }
  const read: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const part of clock.formatToParts(parsed.date)) read[part.type] = part.value;
  const hour = Number(read.hour) % 24;
  return {
    day: `${Number(read.day)} ${MONTHS[Number(read.month) - 1]} ${read.year}`,
    time: `${hour % 12 || 12}:${read.minute} ${hour < 12 ? 'am' : 'pm'}`,
  };
}

/** `24 Aug 2026`, `3 Dec 2026`. The one date format. */
export function formatDate(
  value: DateInput | null | undefined,
  timeZone: string = BUSINESS_TIME_ZONE,
): string | null {
  return partsOf(value, timeZone)?.day ?? null;
}

/** `24 Aug 2026, 2:03 pm`. The one date-and-time format. */
export function formatDateTime(
  value: DateInput | null | undefined,
  timeZone: string = BUSINESS_TIME_ZONE,
): string | null {
  const parts = partsOf(value, timeZone);
  return parts && `${parts.day}, ${parts.time}`;
}

/** `25 Nov 2026 at 11:00 pm`, for a sentence that says when something happens. */
export function formatDateAtTime(
  value: DateInput | null | undefined,
  timeZone: string = BUSINESS_TIME_ZONE,
): string | null {
  const parts = partsOf(value, timeZone);
  return parts && `${parts.day} at ${parts.time}`;
}

/** `2:03 pm`, for a line that has already said which day it means. */
export function formatTime(
  value: DateInput | null | undefined,
  timeZone: string = BUSINESS_TIME_ZONE,
): string | null {
  return partsOf(value, timeZone)?.time ?? null;
}

/**
 * `24 Aug 2026 – 31 Aug 2026`, or the single date where both ends are the same
 * day. An en dash, because a hyphen inside a date range reads as part of a
 * date.
 */
export function formatDateRange(
  from: DateInput | null | undefined,
  to: DateInput | null | undefined,
  timeZone: string = BUSINESS_TIME_ZONE,
): string | null {
  const start = formatDate(from, timeZone);
  const end = formatDate(to, timeZone);
  if (!start || !end) return start ?? end;
  return start === end ? start : `${start} – ${end}`;
}

/**
 * The same date the native `<input type="date">` above it is holding, written
 * so it cannot be misread.
 *
 * A date input always renders in the browser's locale and there is no way to
 * change that, so on a US-locale machine a T&T user picking 1 August sees
 * `08/01/2026` and reads 8 January. The input keeps its native picker, which
 * is the right control on a phone; this is the line printed beside it that
 * says what was actually chosen. Empty in, empty out — an unfilled filter has
 * nothing to restate.
 */
export function dateInputHint(value: string | null | undefined, timeZone: string = BUSINESS_TIME_ZONE): string {
  if (!value) return '';
  return formatDate(value, timeZone) ?? '';
}
