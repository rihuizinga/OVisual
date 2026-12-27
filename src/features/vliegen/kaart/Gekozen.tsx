import { useEffect, useRef } from 'react';
import type { Kaartpunt } from './punten';
import { Puntteken } from './Puntteken';
import styles from './Vliegkaart.module.css';

interface Props {
  punt: Kaartpunt;
  onBegin: () => void;
  onSluit: () => void;
}

/** Wat je koos, met één knop om er te beginnen. */
export function Gekozen({ punt, onBegin, onSluit }: Props) {
  const kop = useRef<HTMLHeadingElement>(null);
  // Zo hoor en voel je meteen waar je bent, en is de knop de volgende stap.
  useEffect(() => kop.current?.focus(), [punt.id]);

  return (
    <section className={styles.gekozen} aria-label="Gekozen plek" onKeyDown={({ key }) => key === 'Escape' && onSluit()}>
      <span className={styles.teken} data-soort={punt.start ? 'start' : 'vliegen'}><Puntteken soort={punt.soort} /></span>
      <div>
        <h2 ref={kop} tabIndex={-1}>{punt.naam}</h2>
        <p>{punt.uitleg}</p>
      </div>
      <button type="button" className={styles.sluit} aria-label="Sluiten" onClick={onSluit}>×</button>
      <button type="button" className={styles.begin} onClick={onBegin}>{punt.start ? 'Begin hier' : 'Vlieg hierheen'}</button>
    </section>
  );
}
