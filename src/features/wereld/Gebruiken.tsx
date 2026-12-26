import { useEffect, useId, useRef, useState } from 'react';
import type { Aanbod, Keuze } from '@/lib/3d/wereld/gebruik/maakGebruik';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { Keuzelijst } from './Keuzelijst';
import styles from './Gebruiken.module.css';

interface Props {
  gebruik: Pick<Wereld['gebruik'], 'doe' | 'kies' | 'rondom'>;
  ding: Aanbod | null;
  metKnoppen: boolean;
}

/** Houdt het euroteken en het bedrag op dezelfde regel. */
const heelBedrag = (tekst: string) => tekst.replaceAll('€ ', '€\u00a0');

/** Wat je nu kunt gebruiken, met een knop voor elke handeling. */
export function Gebruiken({ gebruik, ding, metKnoppen }: Props) {
  const vak = useRef<HTMLDivElement>(null);
  const [rondom, setRondom] = useState<readonly Keuze[] | null>(null);
  const [drukte, setDrukte] = useState(false);
  const id = useId();

  // Na een druk verdwijnt de knop soms, zoals bij een automaat die bezig is; het toetsenbord blijft dan hier.
  useEffect(() => {
    if (drukte && document.activeElement === document.body) (vak.current?.querySelector('button') ?? vak.current)?.focus();
  }, [drukte, ding]);

  const lijst = rondom && (
    <Keuzelijst titel="Wat wil je gebruiken?" keuzes={rondom} onKies={gebruik.kies} onSluit={() => setRondom(null)} />
  );
  if (!ding) return lijst;
  return (
    <>
      <div
        ref={vak}
        className={metKnoppen ? `${styles.vak} ${styles.hoog}` : styles.vak}
        role="group"
        aria-labelledby={id}
        tabIndex={-1}
        onBlur={(event) => event.relatedTarget && setDrukte(false)}
      >
        <div className={styles.kop}>
          <p id={id}>{ding.naam}</p>
          <button type="button" onClick={() => setRondom(gebruik.rondom())}>Iets anders</button>
        </div>
        {ding.reden && ding.handelingen.length === 0 && <p className={styles.reden} role="status">{ding.reden}</p>}
        {ding.handelingen.length > 0 && (
          <div className={styles.handelingen}>
            {ding.handelingen.map((handeling, i) => (
              // Op volgorde, zodat het toetsenbord op dezelfde plek blijft als de volgende stap komt.
              <button
                key={i}
                type="button"
                onClick={() => {
                  setDrukte(true);
                  gebruik.doe(handeling.id);
                }}
              >
                {heelBedrag(handeling.naam)}
              </button>
            ))}
          </div>
        )}
      </div>
      {lijst}
    </>
  );
}
