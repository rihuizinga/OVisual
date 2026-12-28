import { useLayoutEffect, useRef, useState } from 'react';
import { magBewegen } from '@/lib/beweging';
import styles from './Logo.module.css';
import { LOGO_DUUR, logoBeeld } from './logoBeeld';
import { Tekening } from './Tekening';

/** Hapert de telefoon bij het opstarten, dan wacht de animatie even; ze slaat niets over. */
const LANGSTE_STAP = 0.05;

/** De tijd in de animatie. Hij loopt één keer; wie op zijn telefoon teruggaat naar het begin, ziet het logo gewoon staan. */
function useLogotijd() {
  const [tijd, setTijd] = useState(LOGO_DUUR);
  const gespeeld = useRef(false);

  useLayoutEffect(() => {
    if (gespeeld.current || typeof matchMedia !== 'function' || !magBewegen()) return;
    let [t, vorige, verzoek] = [0, 0, 0];
    const stap = (nu: number) => {
      gespeeld.current = true;
      if (vorige) t += Math.min(LANGSTE_STAP, (nu - vorige) / 1000);
      vorige = nu;
      setTijd(t);
      if (t < LOGO_DUUR) verzoek = requestAnimationFrame(stap);
    };
    setTijd(0);
    verzoek = requestAnimationFrame(stap);
    return () => {
      cancelAnimationFrame(verzoek);
      setTijd(LOGO_DUUR);
    };
  }, []);

  return tijd;
}

/**
 * OV staat voor openbaar vervoer, visual voor zien: een oog waar een trein uit komt rijden.
 * Bij het openen tekent een pen het oog, rijdt de trein aan en wordt de naam geschreven.
 */
export function Logo() {
  const tijd = useLogotijd();
  return (
    <span className={styles.logo}>
      <span className="alleen-voorlezen">OVisual</span>
      <Tekening beeld={logoBeeld(tijd)} />
    </span>
  );
}
