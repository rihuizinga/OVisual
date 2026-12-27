import { useEffect, type RefObject } from 'react';

/** Eerst klinkt de gong; daarna spreekt de stem ongeveer zo vlug. */
const [GONG_S, PER_TEKEN_S] = [1.7, 0.065];
/** Zoveel regels staan er tegelijk in beeld. */
export const REGELS = 3;
const KIJK_MS = 250;

/** Welke regel nu bovenaan staat: de regel die klinkt staat in het midden, en aan het eind zie je de laatste drie. */
export function bovensteRegel(sec: number, tekens: number, regels: number): number {
  const klinkt = Math.floor((Math.max(0, sec - GONG_S) / (tekens * PER_TEKEN_S)) * regels);
  return Math.max(0, Math.min(regels - REGELS, klinkt - 1));
}

const ZELF = ['pointerdown', 'wheel', 'keydown'] as const;

function schuifMee(el: HTMLElement, tekens: number): () => void {
  const begin = performance.now();
  el.scrollTop = 0;
  const klok = setInterval(() => {
    const hoog = el.clientHeight / REGELS;
    if (el.scrollHeight <= el.clientHeight) return;
    el.scrollTop = bovensteRegel((performance.now() - begin) / 1000, tekens, Math.round(el.scrollHeight / hoog)) * hoog;
  }, KIJK_MS);
  const stop = () => {
    clearInterval(klok);
    ZELF.forEach((soort) => el.removeEventListener(soort, stop));
  };
  ZELF.forEach((soort) => el.addEventListener(soort, stop, { passive: true }));
  return stop;
}

/** Schuift een lange tekst regel voor regel mee met de stem, tot je er zelf in schuift. */
export function useMeelezen(vak: RefObject<HTMLElement | null>, tekst: string | null) {
  useEffect(() => (vak.current && tekst ? schuifMee(vak.current, tekst.length) : undefined), [vak, tekst]);
}
