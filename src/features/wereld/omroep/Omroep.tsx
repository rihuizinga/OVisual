import { useEffect, useRef, useState } from 'react';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { useMeelezen } from './meelezen';
import styles from './Omroep.module.css';

interface Props {
  wereld: Pick<Wereld, 'bijOmroep'> | null;
  /** Iemand kijkt je aan. Dan is dit één regel, zodat er geen tekst over een gezicht valt; met een tik lees je alles. */
  klein?: boolean;
}

/** Wat er wordt omgeroepen, ook voor wie het niet hoort of het geluid uit heeft. Een lange tekst schuift mee met de stem. */
export function Omroep({ wereld, klein = false }: Props) {
  const [tekst, setTekst] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const vak = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const stop = wereld?.bijOmroep((regel) => {
      setTekst(regel?.tekst ?? null);
      setOpen(false);
    });
    return () => {
      stop?.();
      setTekst(null);
    };
  }, [wereld]);
  const dicht = klein && !open;
  useMeelezen(vak, dicht ? null : tekst);

  return (
    <>
      <div role="status" className={dicht ? 'alleen-voorlezen' : styles.vak}>
        {tekst && (
          <p className={styles.omroep}>
            <strong>Omroep</strong> <span ref={vak} className={styles.tekst} tabIndex={dicht ? undefined : 0}>{tekst}</span>
          </p>
        )}
      </div>
      {klein && tekst && (
        <button type="button" className={styles.knop} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Omroep: kleiner' : 'Omroep: tik om te lezen'}
        </button>
      )}
    </>
  );
}
