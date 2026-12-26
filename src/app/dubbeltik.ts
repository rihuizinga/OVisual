import { useCallback, useEffect, useRef } from 'react';

const DUBBELTIK_MS = 500;
const ZELFDE_PLEK_PX = 24;

interface Tik {
  x: number;
  y: number;
}

/**
 * De tweede van twee snelle tikken komt op het volgende scherm terecht, op een knop die daar toevallig staat.
 * Geeft een functie die zegt of deze stap zo'n tweede tik is: snel na de vorige stap, op dezelfde plek.
 */
export function useDubbeltik(): () => boolean {
  const tik = useRef<Tik>({ x: 0, y: 0 });
  const vorigeStap = useRef<(Tik & { moment: number }) | null>(null);

  useEffect(() => {
    const onthoud = ({ clientX, clientY }: MouseEvent) => {
      tik.current = { x: clientX, y: clientY };
    };
    addEventListener('click', onthoud, true);
    return () => removeEventListener('click', onthoud, true);
  }, []);

  return useCallback(() => {
    const [moment, { x, y }, vorige] = [performance.now(), tik.current, vorigeStap.current];
    const dubbel = vorige !== null && moment - vorige.moment < DUBBELTIK_MS && Math.hypot(x - vorige.x, y - vorige.y) < ZELFDE_PLEK_PX;
    if (!dubbel) vorigeStap.current = { x, y, moment };
    return dubbel;
  }, []);
}
