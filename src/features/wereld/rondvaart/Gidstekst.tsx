import { useEffect, useState } from 'react';
import type { Vaarzin } from '@/lib/3d/boot';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import styles from './Gidstekst.module.css';

const KIJK_MS = 150;
const WIE: Record<Vaarzin['wie'], string> = { gids: 'Gids', brug: 'Vanaf de brug' };

/** Wat de gids op de boot vertelt, of wat iemand vanaf een brug roept. */
export function Gidstekst({ wereld }: { wereld: Pick<Wereld, 'vaarzin'> }) {
  const [zin, setZin] = useState<Vaarzin | null>(null);
  useEffect(() => {
    const klok = setInterval(() => setZin(wereld.vaarzin()), KIJK_MS);
    return () => clearInterval(klok);
  }, [wereld]);
  return (
    <div role="status" className={zin ? styles.vak : 'alleen-voorlezen'}>
      {zin && <p className={styles.tekst} data-wie={zin.wie}><strong>{WIE[zin.wie]}</strong> {zin.tekst}</p>}
    </div>
  );
}
