import { useEffect, useId, useRef } from 'react';
import { SPELER } from '@/lib/gesprek';
import type { Praatstand } from '@/lib/3d/reizigers';
import styles from './Praten.module.css';

interface Props {
  stand: Praatstand;
  praat: { antwoord: (nummer: number) => void; ietsAnders: () => void; stop: () => void };
  /** Waar het toetsenbord heen gaat als het gesprek klaar is. */
  terug: () => HTMLElement | null | undefined;
}

/** Een gesprek met iemand voor je: wat die zegt, en wat jij kunt antwoorden. */
export function Praten({ stand: { naam, jij, bellen, keuzes }, praat, terug }: Props) {
  const vak = useRef<HTMLDivElement>(null);
  const terugNaar = useRef(terug);
  const id = useId();

  useEffect(() => {
    const naar = terugNaar.current;
    vak.current?.focus({ preventScroll: true });
    return () => naar()?.focus({ preventScroll: true });
  }, []);

  // Een nieuwe zin begint bovenaan, en het toetsenbord begint weer bij het eerste antwoord.
  useEffect(() => {
    vak.current?.scrollTo?.({ top: 0 });
    if (vak.current?.contains(document.activeElement)) vak.current.focus({ preventScroll: true });
  }, [bellen]);

  return (
    <div
      ref={vak}
      className={styles.vak}
      role="group"
      aria-labelledby={id}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape') praat.stop();
        else if (/^[1-9]$/.test(event.key) && Number(event.key) <= keuzes.length) praat.antwoord(Number(event.key) - 1);
        else return;
        event.preventDefault();
      }}
    >
      <p id={id} className={styles.naam}>{naam}</p>
      <div role="status" className={styles.zinnen}>
        {jij && <p className={styles.jij}><span>Jij:</span> {jij}</p>}
        {bellen.map((tekst, i) => <p key={`${i}-${tekst}`} className={styles.zin}>{tekst}</p>)}
      </div>
      <div className={styles.antwoorden}>
        {keuzes.map((tekst, i) => (
          <button key={`${i}-${tekst}`} type="button" onClick={() => praat.antwoord(i)}>{tekst}</button>
        ))}
      </div>
      <div className={styles.verder}>
        {keuzes.length > 0 && <button type="button" onClick={praat.ietsAnders}>{SPELER.anders}</button>}
        <button type="button" onClick={praat.stop}>{keuzes.length > 0 ? SPELER.stop : 'Dag!'}</button>
      </div>
    </div>
  );
}
