import { useEffect, useRef } from 'react';
import type { Kaartpunt } from './punten';
import { Puntteken } from './Puntteken';
import styles from './Vliegkaart.module.css';

interface Props {
  punt: Kaartpunt;
  onBegin: () => void;
  onLand?: (() => void) | undefined;
  /** Wijs er de weg heen vanaf waar je staat. */
  onWijs: () => void;
  onSluit: () => void;
}

/** Wat je koos, met een knop om erheen te lopen of te rijden, en soms een om er meteen te staan. */
export function Gekozen({ punt, onBegin, onWijs, onSluit, onLand }: Props) {
  const kop = useRef<HTMLHeadingElement>(null);
  // Zo hoor en voel je meteen waar je bent, en is de knop de volgende stap.
  useEffect(() => kop.current?.focus(), [punt.id]);

  return (
    <section className={styles.gekozen} aria-label="Gekozen plek" onKeyDown={({ key }) => key === 'Escape' && onSluit()}>
      <span className={styles.teken} data-soort={punt.start ? 'start' : 'plek'}><Puntteken id={punt.id} soort={punt.soort} /></span>
      <div>
        <h2 ref={kop} tabIndex={-1}>{punt.naam}</h2>
        {punt.uitleg && <p>{punt.uitleg}</p>}
      </div>
      <button type="button" className={styles.sluit} aria-label="Sluiten" onClick={onSluit}>×</button>
      <div className={styles.keuzes}>
        <button type="button" onClick={onWijs}>Wijs de weg</button>
        {onLand ? <button type="button" data-tweede="" onClick={onLand}>Land hier</button> : punt.start && <button type="button" data-tweede="" onClick={onBegin}>Begin hier</button>}
      </div>
    </section>
  );
}
