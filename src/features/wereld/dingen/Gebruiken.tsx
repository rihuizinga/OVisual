import { useEffect, useId, useRef, useState } from 'react';
import type { Aanbod } from '@/lib/3d/wereld/gebruik/maakGebruik';
import { OPSTAAN } from '@/lib/3d/wereld/gebruik/zitten';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import styles from './Gebruiken.module.css';

interface Props {
  gebruik: Pick<Wereld['gebruik'], 'doe'>;
  ding: Aanbod | null;
}

/** Zoveel knoppen staan er tegelijk naast 'Meer'. */
const PER_KEER = 2;

/** De knoppen die nu in beeld staan, en of er nog andere zijn. Nooit een lijst waarvan de helft ongemerkt buiten beeld valt. */
function verdeel({ id, handelingen }: Aanbod, keer: number) {
  // Zittend wil je naar buiten kijken; anders past een derde knop net zo goed als 'Meer'.
  if (handelingen.length <= (id === OPSTAAN ? PER_KEER : PER_KEER + 1)) return { nu: handelingen, volgende: null };
  const keren = Math.ceil(handelingen.length / PER_KEER);
  const nu = Math.min(keer, keren - 1);
  return { nu: handelingen.slice(nu * PER_KEER, (nu + 1) * PER_KEER), volgende: (nu + 1) % keren };
}

/** Houdt het euroteken en het bedrag op dezelfde regel, en zegt waar een lang woord mag breken. */
const opKnop = (tekst: string) => tekst.replaceAll('€ ', '€\u00a0').replaceAll('tussenverdieping', 'tussen\u00adverdieping');

/** Wat je nu kunt gebruiken. De knoppen zweven bij het ding zelf; `zetPlekken` laat ze meebewegen. */
export function Gebruiken({ gebruik, ding }: Props) {
  const vak = useRef<HTMLDivElement>(null);
  const [drukte, setDrukte] = useState(false);
  const [keer, setKeer] = useState(0);
  const [vorig, setVorig] = useState(ding?.id);
  if (vorig !== ding?.id) {
    setVorig(ding?.id);
    setKeer(0);
  }
  const id = useId();

  // Na een druk verdwijnt de knop soms, zoals bij een automaat die bezig is; het toetsenbord blijft dan hier.
  useEffect(() => {
    if (drukte && document.activeElement === document.body) (vak.current?.querySelector('button') ?? vak.current)?.focus();
  }, [drukte, ding]);

  if (!ding) return null;
  const { nu, volgende } = verdeel(ding, keer);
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
              {opKnop(handeling.naam)}
            </button>
          ))}
          {volgende !== null && (
            <button type="button" className={styles.meer} onClick={() => setKeer(volgende)}>{volgende === 0 ? 'Terug' : 'Meer'}</button>
          )}
        </div>
      )}
    </div>
  );
}
