import { useEffect, useState } from 'react';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import styles from './Omroep.module.css';

interface Props {
  wereld: Pick<Wereld, 'bijOmroep'> | null;
  /** Er staat al een kort bericht; dan komt de omroep daaronder. */
  onderBericht: boolean;
}

/** Wat er op het perron wordt omgeroepen, ook voor wie het niet hoort of het geluid uit heeft. */
export function Omroep({ wereld, onderBericht }: Props) {
  const [tekst, setTekst] = useState<string | null>(null);
  useEffect(() => {
    const stop = wereld?.bijOmroep((regel) => setTekst(regel?.tekst ?? null));
    return () => {
      stop?.();
      setTekst(null);
    };
  }, [wereld]);

  return (
    <div role="status">
      {tekst && (
        <p className={styles.omroep} data-lager={onderBericht || undefined}>
          <strong>Omroep</strong> {tekst}
        </p>
      )}
    </div>
  );
}
