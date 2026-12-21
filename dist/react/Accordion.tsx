'use client';

import { type ReactNode, useId, useState, useSyncExternalStore } from 'react';

const subscribe = () => () => {};

export type AccordionItem = { id?: string | null; question: string; answer: ReactNode };

/**
 * Brand-scale questions and expandable sections: each question a
 * button inside an h3 with `aria-expanded` and `aria-controls`, each answer a region labelled by
 * its question; several may be open. The server HTML has every answer shown (no script, no hidden
 * answers); once the page is live every answer closes and the buttons open them.
 */
export type AccordionProps = { items: readonly AccordionItem[]; heading?: 'h3' | 'h4' };

export function Accordion({ items, heading: Heading = 'h3' }: AccordionProps) {
  const base = useId();
  // False in the server HTML (and while hydrating), true once the page is live.
  const live = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [open, setOpen] = useState<Set<string | number>>(() => new Set());
  const isOpen = (key: string | number) => !live || open.has(key);
  const toggle = (index: string | number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  return (
    <div className="kairos-accordion">
      {items.map((item, index) => {
        const buttonId = `${base}-q${index}`;
        const panelId = `${base}-a${index}`;
        const key = item.id ?? index;
        const expanded = isOpen(key);
        return (
          <div key={key} className="kairos-accordion-item" data-open={expanded ? '' : undefined}>
            <Heading className="kairos-accordion-heading">
              <button
                type="button"
                id={buttonId}
                className="kairos-accordion-button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => toggle(key)}
              >
                <span className="kairos-type-statement kairos-accordion-question">{item.question}</span>
                <span className="kairos-accordion-mark" aria-hidden="true" />
              </button>
            </Heading>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className="kairos-accordion-panel"
              hidden={!expanded}
            >
              <div className="kairos-accordion-panel-in kairos-type-body">
                {typeof item.answer === 'string' ? <p>{item.answer}</p> : item.answer}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
