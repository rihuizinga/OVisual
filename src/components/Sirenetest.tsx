import { useEffect, useRef, useState } from 'react';
import { isSirenetest } from '@/lib/tijd/feestdagen';
import { speelSirene } from '@/lib/tijd/sirene';
import { useNu } from '@/lib/useNu';
import styles from './Sirenetest.module.css';

/** Verrassing op de eerste maandag van de maand. Geluid komt er pas als je erom vraagt. */
export function Sirenetest() {
  const nu = useNu(5000);
  const [speelt, setSpeelt] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  if (!isSirenetest(nu)) return null;

  function wissel() {
    if (speelt) stop.current?.();
    else stop.current = speelSirene(() => setSpeelt(false));
    setSpeelt(!speelt);
  }

  return (
    <div className={styles.test} role="status">
      <p><strong>Dit is een test.</strong> Eerste maandag van de maand, 12:00 uur. Er is niets aan de hand.</p>
      <button type="button" onClick={wissel}>{speelt ? 'Stil' : 'Hoor de sirene'}</button>
    </div>
  );
}
