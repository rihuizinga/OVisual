import { useState } from 'react';
import styles from './Logo.module.css';

const OOG = 'M19 44.5C13 42 8.5 38 4 31C13 16 22 10 32 10S51 16 60 31C55.5 38 51 42 45 44.5';
/** Twee rails en twee bielzen, van dichtbij het oog tot vlak voor je. */
const SPOOR = ['M25.5 46.5L20.5 59M38.5 46.5L43.5 59', 'M25 49.5H39', 'M22.8 55.5H41.2'];
/** Getekend in dezelfde ronde lijn als het oog: O, V, i, s, u, a en l. */
const LETTERS = [
  'M33 32A13 13 0 1 0 7 32A13 13 0 1 0 33 32',
  'M41 19L51.5 45L62 19',
  'M72 27V45M72 19v.01',
  'M92 30.4C90.6 28.1 88.8 27 86.5 27C83 27 81.2 29 81.2 31.2C81.2 37.5 92.6 34.2 92.6 40.4C92.6 43.3 90 45 86.8 45S81.8 43.8 80.5 41.5',
  'M102 27V37.6A7.2 7.4 0 0 0 116.4 37.6M116.4 27V45',
  'M143.6 36A9 9 0 1 0 125.6 36A9 9 0 1 0 143.6 36M143.6 27V45',
  'M153.6 18V45',
];

/**
 * OV staat voor openbaar vervoer, visual voor zien: een oog waar een trein uit komt rijden.
 * Bij het openen gaat het oog open en rijdt de trein aan. Dat gebeurt één keer; wie terugkomt, ziet het logo gewoon staan.
 */
export function Logo() {
  const [klaar, setKlaar] = useState(false);
  return (
    <span className={klaar ? styles.logo : `${styles.logo} ${styles.speelt}`}>
      <span className="alleen-voorlezen">OVisual</span>
      <svg viewBox="1 7 225 55" aria-hidden="true">
        <g className={styles.knippert} onAnimationEnd={(e) => { if (e.target === e.currentTarget) setKlaar(true); }}>
          <path className={styles.oog} d={OOG} />
        </g>
        <g className={styles.spoor}>{SPOOR.map((d) => <path key={d} d={d} />)}</g>
        <g className={styles.trein}>
          <path d="M27 19H37A6 6 0 0 1 43 25V36A5 5 0 0 1 38 41H26A5 5 0 0 1 21 36V25A6 6 0 0 1 27 19Z" />
          <rect x="24.6" y="23" width="14.8" height="8" rx="2" />
          <circle cx="26.4" cy="36" r="1.7" />
          <circle cx="37.6" cy="36" r="1.7" />
        </g>
        <g className={styles.woord} transform="translate(68)">{LETTERS.map((d) => <path key={d} d={d} />)}</g>
      </svg>
    </span>
  );
}
