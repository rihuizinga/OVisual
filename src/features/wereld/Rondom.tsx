import { useState } from 'react';
import type { Keuze } from '@/lib/3d/wereld/gebruik/maakGebruik';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { Keuzelijst } from './dingen/Keuzelijst';
import styles from './menu/Menu.module.css';

/** Alles wat je hier kunt gebruiken in een lijst, voor wie niet precies kan tikken of met het toetsenbord speelt. */
export function Rondom({ gebruik }: { gebruik: Pick<Wereld['gebruik'], 'kies' | 'rondom'> }) {
  const [keuzes, setKeuzes] = useState<readonly Keuze[] | null>(null);
  return (
    <>
      <button type="button" className={styles.rij} aria-haspopup="dialog" onClick={() => setKeuzes(gebruik.rondom())}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>
        Dingen om je heen
      </button>
      {keuzes && (
        <Keuzelijst titel="Wat wil je gebruiken?" keuzes={keuzes} onKies={gebruik.kies} onSluit={() => setKeuzes(null)} />
      )}
    </>
  );
}
