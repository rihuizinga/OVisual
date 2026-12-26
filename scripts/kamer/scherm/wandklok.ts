import { klokstand, totVolgendeTik } from '../logica/klok.ts';

/**
 * De klok aan de muur loopt op de echte tijd. Alleen wie terugkijkt, ziet de tijd van toen.
 * Elke tik leest de tijd opnieuw, dus na slapen klopt de klok meteen weer.
 */
export function maakWandklok(svg: SVGSVGElement, terugblik: () => number | undefined, bijTik: () => void) {
  let wekker: number | undefined;

  function zet(): void {
    const { uren, minuten, seconden, licht } = klokstand(terugblik() ?? Date.now());
    svg.dataset.licht = licht;
    svg.style.setProperty('--uur', `${uren * 30 + minuten / 2}deg`);
    svg.style.setProperty('--minuut', `${minuten * 6}deg`);
    svg.style.setProperty('--seconde', `${seconden * 6}deg`);
    svg.querySelector('.klok')?.setAttribute('aria-label', `Klok: ${uren}:${String(minuten).padStart(2, '0')}`);
  }

  function tik(): void {
    clearTimeout(wekker);
    zet();
    bijTik();
    wekker = window.setTimeout(tik, totVolgendeTik(Date.now()));
  }

  document.addEventListener('visibilitychange', tik);
  addEventListener('pageshow', tik);
  return { zet, begin: tik };
}
