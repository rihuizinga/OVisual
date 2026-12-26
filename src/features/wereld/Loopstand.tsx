import { useState } from 'react';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import styles from './Loopstand.module.css';

/** Rennen aan of uit, en de camera weer achter je. Allebei met één tik, hoe je ook stuurt. */
export function Loopstand({ wereld, metKnoppen }: { wereld: Pick<Wereld, 'ren' | 'achterMij'>; metKnoppen: boolean }) {
  const [rent, setRent] = useState(false);

  function wissel() {
    wereld.ren(!rent);
    setRent(!rent);
  }

  return (
    <div role="group" aria-label="Lopen en kijken" className={metKnoppen ? styles.hoog : undefined}>
      <button type="button" className={`${styles.rond} ${styles.ren}`} aria-pressed={rent} aria-label="Rennen" onClick={wissel}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="15.5" cy="4.5" r="1.8" />
          <path d="M7 10.5l3-3 4 1-2.5 5 3.5 3v4.5M11.5 13.5L9.5 17H5M14 8.5l2 3h3.5" />
        </svg>
      </button>
      <button type="button" className={`${styles.rond} ${styles.achter}`} aria-label="Camera achter mij" onClick={wereld.achterMij}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="6" r="2.5" />
          <path d="M8 13c0-2.4 1.6-3.5 4-3.5s4 1.1 4 3.5M12 21v-5M9.5 18.5L12 16l2.5 2.5" />
        </svg>
      </button>
    </div>
  );
}
