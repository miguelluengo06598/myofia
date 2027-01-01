export const FORM_ID = 'cuestionario';
const HEADER = 72;

export const inView = (el: HTMLElement) => {
  const top = el.getBoundingClientRect().top;
  return top >= HEADER - 16 && top < window.innerHeight * 0.45;
};

/** Lleva al cuestionario tal y como estaba, sin perder nada de lo contestado. */
export function goToForm(focus = true) {
  const el = document.getElementById(FORM_ID);
  if (!el) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Desde lejos se salta: cruzar toda la página en movimiento marea y retrasa
  const far = Math.abs(el.getBoundingClientRect().top) > window.innerHeight * 2;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - HEADER, behavior: calm || far ? 'instant' : 'smooth' });
  if (focus) el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
}
