'use client';

import { FORM_ID, goToForm } from './goToForm';

/** Vuelve al cuestionario. Sin JavaScript funciona como un enlace normal. */
export default function StartLink({ className, children }: { className: string; children: React.ReactNode }) {
  return <a href={`#${FORM_ID}`} className={className} onClick={(e) => { e.preventDefault(); goToForm(); }}>{children}</a>;
}
