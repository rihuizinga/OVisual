import { useEffect, useId, useRef, useState } from 'react';
import type { Aanbod } from '@/lib/3d/wereld/gebruik/maakGebruik';
import { OPSTAAN } from '@/lib/3d/wereld/gebruik/zitten';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import styles from './Gebruiken.module.css';

interface Props {
  gebruik: Pick<Wereld['gebruik'], 'doe'>;
  ding: Aanbod | null;
}

/** Houdt het euroteken en het bedrag op dezelfde regel. */
const heelBedrag = (tekst: string) => tekst.replaceAll('€ ', '€\u00a0');

/** Wat je nu kunt gebruiken. De knoppen zweven bij het ding zelf; `zetPlekken` laat ze meebewegen. */
export function Gebruiken({ gebruik, ding }: Props) {
  const vak = useRef<HTMLDivElement>(null);
  const [drukte, setDrukte] = useState(false);
  const id = useId();

  // Na een druk verdwijnt de knop soms, zoals bij een automaat die bezig is; het toetsenbord blijft dan hier.
  useEffect(() => {
    if (drukte && document.activeElement === document.body) (vak.current?.querySelector('button') ?? vak.current)?.focus();
  }, [drukte, ding]);

  if (!ding) return null;
  return (
    <div
      ref={vak}
      className={styles.vak}
      data-kaart=""
      data-altijd={ding.id === OPSTAAN ? '' : undefined}
      role="group"
      aria-labelledby={id}
      tabIndex={-1}
      onBlur={(event) => event.relatedTarget && setDrukte(false)}
    >
      <p id={id} className={styles.naam}>{ding.naam}</p>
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
  );
}
