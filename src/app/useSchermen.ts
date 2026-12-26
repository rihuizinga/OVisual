import { useCallback, useEffect, useState } from 'react';
import { useDubbeltik } from './dubbeltik';

const huidigeDiepte = () => Number((history.state as { diepte?: number } | null)?.diepte ?? 0);

interface Opslag<T> {
  /** Schermen die openstonden toen de pagina dichtging. */
  lees: () => T[];
  bewaar: (stapel: T[]) => void;
}

/**
 * Stapel schermen die meeloopt met de browsergeschiedenis, zodat de terugknop
 * en terugveeg van de telefoon één scherm teruggaan. `opslag` moet stabiel zijn.
 */
export function useSchermen<T>(opslag: Opslag<T>) {
  const [stapel, setStapel] = useState<T[]>(opslag.lees);
  const [begin] = useState(stapel.length);

  useEffect(() => {
    // Na herladen kent de browser de stappen nog; in een nieuw tabblad maken we ze opnieuw.
    history.replaceState({ diepte: Math.min(huidigeDiepte(), begin) }, '');
    for (let diepte = huidigeDiepte() + 1; diepte <= begin; diepte++) history.pushState({ diepte }, '');
    const terug = () => setStapel((huidig) => huidig.slice(0, huidigeDiepte()));
    addEventListener('popstate', terug);
    return () => removeEventListener('popstate', terug);
  }, [begin]);

  useEffect(() => opslag.bewaar(stapel), [opslag, stapel]);

  const isDubbeltik = useDubbeltik();
  const open = useCallback(
    (scherm: T) => {
      if (isDubbeltik()) return;
      history.pushState({ diepte: stapel.length + 1 }, '');
      setStapel([...stapel, scherm]);
      scrollTo(0, 0);
    },
    [stapel, isDubbeltik],
  );

  const terug = useCallback(() => {
    if (!isDubbeltik()) history.back();
  }, [isDubbeltik]);

  /** Zelfde scherm met nieuwere gegevens. */
  const werkBij = (plek: number, scherm: T) => setStapel((huidig) => huidig.map((oud, i) => (i === plek ? scherm : oud)));

  return { stapel, open, werkBij, terug };
}
