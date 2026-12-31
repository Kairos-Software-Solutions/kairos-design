'use client';

import { useEffect } from 'react';
import { installOpenCloseMotion } from './openClose';

/**
 * Eases everything that opens, appears or closes inside the app: a fold, the
 * fields under a choice, a message under a form, a step taking another's
 * place. Render it once, in the root layout. It draws nothing.
 *
 * `data-motion="none"` on an element leaves everything inside it alone.
 */
export default function OpenCloseMotion() {
  useEffect(() => installOpenCloseMotion(), []);
  return null;
}
