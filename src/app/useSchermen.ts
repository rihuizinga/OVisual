import { useCallback, useEffect, useState } from 'react';

/**
 * Stapel schermen die meeloopt met de browsergeschiedenis, zodat de terugknop
 * en terugveeg van de telefoon één scherm teruggaan.
 */
export function useSchermen<T>() {
  const [stapel, setStapel] = useState<T[]>([]);

  useEffect(() => {
    // Na herladen is de stapel leeg; begin dan ook in de geschiedenis opnieuw.
    history.replaceState({ diepte: 0 }, '');
    const terug = (event: PopStateEvent) => {
      const diepte = Number((event.state as { diepte?: number } | null)?.diepte ?? 0);
      setStapel((huidig) => huidig.slice(0, diepte));
    };
    addEventListener('popstate', terug);
    return () => removeEventListener('popstate', terug);
  }, []);

  const open = useCallback(
    (scherm: T) => {
      history.pushState({ diepte: stapel.length + 1 }, '');
      setStapel([...stapel, scherm]);
      scrollTo(0, 0);
    },
    [stapel],
  );

  return { stapel, open, terug: () => history.back() };
}
