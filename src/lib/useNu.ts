import { useEffect, useState } from 'react';

/** Huidige tijd, bijgewerkt om de zoveel milliseconden, en meteen als dit scherm of de pagina weer in beeld komt. */
export function useNu(interval: number): number {
  const [nu, setNu] = useState(() => Date.now());
  useEffect(() => {
    const kijk = () => setNu(Date.now());
    // Een scherm dat onder een ander lag, stond stil. Begint het weer, dan is de tijd al verder.
    const meteen = setTimeout(kijk, 0);
    const klok = setInterval(kijk, interval);
    document.addEventListener('visibilitychange', kijk);
    addEventListener('pageshow', kijk);
    return () => {
      clearTimeout(meteen);
      clearInterval(klok);
      document.removeEventListener('visibilitychange', kijk);
      removeEventListener('pageshow', kijk);
    };
  }, [interval]);
  return nu;
}
