import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { PersonageScherm } from '@/features/personage';
import '@/styles/basis.css';

/** Het scherm waarin je je eigen personage samenstelt, los van de wereld. */
export function toon(canvas: HTMLCanvasElement) {
  const houder = document.createElement('main');
  canvas.replaceWith(houder);
  createRoot(houder).render(createElement(PersonageScherm, { onKlaar: () => location.reload() }));
}
