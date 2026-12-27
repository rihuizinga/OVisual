import { useEffect, useId, useRef, useState } from 'react';
import type { Aanbod } from '@/lib/3d/wereld/gebruik/maakGebruik';
import { OPSTAAN } from '@/lib/3d/wereld/gebruik/zitten';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import styles from './Gebruiken.module.css';

interface Props {
  gebruik: Pick<Wereld['gebruik'], 'doe'>;
  ding: Aanbod | null;
}

/** Zittend wil je naar buiten kijken: meer knoppen dan dit staan achter 'Meer'. */
const HOOGSTENS = 2;

/** De knoppen die nu in beeld staan, en of er nog andere zijn. */
function verdeel({ id, handelingen }: Aanbod, meer: boolean) {
  if (id !== OPSTAAN || handelingen.length <= HOOGSTENS) return { nu: handelingen, wissel: null };
  return meer ? { nu: handelingen.slice(HOOGSTENS), wissel: 'Terug' } : { nu: handelingen.slice(0, HOOGSTENS), wissel: 'Meer' };
}

/** Houdt het euroteken en het bedrag op dezelfde regel. */
const heelBedrag = (tekst: string) => tekst.replaceAll('€ ', '€\u00a0');

/** Wat je nu kunt gebruiken. De knoppen zweven bij het ding zelf; `zetPlekken` laat ze meebewegen. */
export function Gebruiken({ gebruik, ding }: Props) {
  const vak = useRef<HTMLDivElement>(null);
  const [drukte, setDrukte] = useState(false);
  const [meer, setMeer] = useState(false);
  const id = useId();

  // Na een druk verdwijnt de knop soms, zoals bij een automaat die bezig is; het toetsenbord blijft dan hier.
  useEffect(() => {
    if (drukte && document.activeElement === document.body) (vak.current?.querySelector('button') ?? vak.current)?.focus();
  }, [drukte, ding]);

  if (!ding) return null;
  const { nu, wissel } = verdeel(ding, meer);
  return (
    <div
      ref={vak}
      className={styles.vak}
      data-kaart=""
      data-altijd={ding.altijd ? '' : undefined}
      data-laag={ding.laag ? '' : undefined}
      role="group"
      aria-labelledby={id}
      tabIndex={-1}
      onBlur={(event) => event.relatedTarget && setDrukte(false)}
    >
      <p id={id} className={styles.naam}>{ding.naam}</p>
      {ding.reden && ding.handelingen.length === 0 && <p className={styles.reden} role="status">{ding.reden}</p>}
      {ding.handelingen.length > 0 && (
        <div className={styles.handelingen} data-naast={ding.id === OPSTAAN || undefined}>
          {nu.map((handeling, i) => (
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
          {wissel && <button type="button" className={styles.meer} onClick={() => setMeer(!meer)}>{wissel}</button>}
        </div>
      )}
    </div>
  );
}
