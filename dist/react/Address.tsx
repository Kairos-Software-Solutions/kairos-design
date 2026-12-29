import { Fragment, type CSSProperties, type ReactNode } from 'react';

/**
 * An email address or a domain, wrapped where a person can still read it.
 *
 * It stays on one line when it fits. When it doesn't, it breaks after the @,
 * then after a dot: "nadia@" / "breadfruitandsons.com". A browser left to
 * itself breaks after any hyphen ("breadfruit-" / "mail.test"), and inside a
 * word wherever the text around it may break anywhere, which left "m" from
 * ".com" alone on the next line. It is never cut with "…", because the end is
 * what tells two addresses apart. The text is unchanged, so copying it gives
 * the real address.
 */
export interface AddressProps {
  children: string;
  /** What follows it with no space, such as a full stop. Given here it never drops to the next line alone. `withAddresses` finds it by itself. */
  after?: string;
  className?: string;
}

/** A piece longer than this can be wider than a narrow column by itself, so it alone may break inside, and only there. */
const LONG = 12;

/** Where a long piece's end starts: after its last "+" when that leaves a short word, else its last four letters. */
function endOf(piece: string): number {
  const plus = piece.lastIndexOf('+') + 1;
  const rest = piece.length - plus;
  return plus > 0 && rest >= 4 && rest <= LONG + 1 ? plus : piece.length - 4;
}

export default function Address({ children: address, after, className }: AddressProps) {
  // The last @, since a quoted name before it may hold one. A leading @ ("@breadfruit-mail.test") stays with its domain.
  const at = address.lastIndexOf('@');
  const halves = at > 0 ? [address.slice(0, at + 1), address.slice(at + 1)] : [address];
  const longest = Math.max(...address.split(/(?<=[@.])/).map((piece) => piece.length));
  return (
    <span
      className={className ? `kairos-address ${className}` : 'kairos-address'}
      style={longest > LONG ? ({ '--kairos-address-longest': longest } as CSSProperties) : undefined}
    >
      {halves.map((half, index) => (
        <Fragment key={index}>
          {index > 0 ? <wbr /> : null}
          {/* Each half is a box, so the domain moves to the next line whole
              before it breaks: "nadia@localdevco." / "tt" can't happen. */}
          <span className="kairos-address-half">
            {half.split(/(?<=\.)/).map((piece, place, pieces) => {
              const end = index === halves.length - 1 && place === pieces.length - 1 ? after : null;
              return (
                <Fragment key={place}>
                  {place > 0 ? <wbr /> : null}
                  {piece.length > LONG ? (
                    <span className="kairos-address-long">
                      {piece.slice(0, endOf(piece))}
                      {/* Its end stays together, so an "@" never sits alone on a line. */}
                      <span className="kairos-address-end">{piece.slice(endOf(piece))}{end}</span>
                    </span>
                  ) : (
                    <span>{piece}{end}</span>
                  )}
                </Fragment>
              );
            })}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

/** Any address, and a domain with a hyphen, which a browser would split there. */
const FOUND = /[A-Za-z0-9._%+-]*@?[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*(?:\.[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*)+/g;

/** What stays on the address's line: the end of a sentence, or the dot before the next fact. */
const AFTER = /^(?:[.,;:!?)\]’”]+| ·)/;

/** The dot between two facts stays on the first one's line. Left to a browser it could sit on a line alone, between two addresses that each need their own. */
const tieDots = (words: string): string => words.replaceAll(' · ', '\u00a0· ');

/** The same shape as a domain, and not one: "kairos-logo.png". */
const FILE = /\.(?:png|jpe?g|webp|gif|svg|heic|avif|pdf|csv|xlsx?|docx?|txt|html?|zip|json|mp3|wav|m4a|flac|mp4|mov)$/i;

/**
 * A sentence with every address in it drawn as an `Address`. One without any comes back as the same string, and
 * anything that isn't a string as it is. The sentence is one element, so it stays one line of words inside a grid.
 */
export function withAddresses(text: ReactNode): ReactNode {
  if (typeof text !== 'string') return text;
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(FOUND)) {
    if (!/[^@\s]@/.test(match[0]) && (!match[0].includes('-') || FILE.test(match[0]))) continue;
    const end = match.index + match[0].length;
    const after = AFTER.exec(text.slice(end))?.[0];
    out.push(tieDots(text.slice(last, match.index)), <Address key={match.index} after={after}>{match[0]}</Address>);
    last = end + (after?.length ?? 0);
  }
  if (out.length === 0) return text;
  if (out.length === 2 && text.length === last && out[0] === '') return out[1];
  out.push(tieDots(text.slice(last)));
  return <span>{out}</span>;
}
