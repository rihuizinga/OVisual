import { useId, useRef } from 'react';
import type { Bestemming, Bestemmingsgroep } from '@/lib/3d/wereld/spel/bestemmingen';
import styles from './GaNaar.module.css';

interface Props {
  groepen: readonly Bestemmingsgroep[];
  /** Er is een lift, maar die kan nog niemand vanzelf meenemen. */
  metLift: boolean;
  onKies: (bestemming: Bestemming) => void;
}

/** Kies een plek en je personage loopt er zelf heen; ook handig als vegen niet gaat. */
export function GaNaar({ groepen, metLift, onKies }: Props) {
  const venster = useRef<HTMLDialogElement>(null);
  const id = useId();
  const sluit = () => venster.current?.close();

  return (
    <>
      <button type="button" className={styles.open} aria-haspopup="dialog" onClick={() => venster.current?.showModal()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" />
          <circle cx="12" cy="10" r="2.2" />
        </svg>
        Loop naar
      </button>
      <dialog ref={venster} className={styles.lijst} aria-labelledby={id} onClick={(event) => event.target === venster.current && sluit()}>
        <div className={styles.kop}>
          <h2 id={id}>Loop naar</h2>
          <button type="button" className={styles.sluit} onClick={sluit}>Sluiten</button>
        </div>
        {metLift && <p className={styles.uitleg}>De lift werkt hier nog niet. Je loopt via de trap of roltrap.</p>}
        {groepen.map(({ kop, bestemmingen }) => (
          <section key={kop} aria-label={kop}>
            <h3>{kop}</h3>
            <ul>
              {bestemmingen.map((bestemming) => (
                <li key={bestemming.id}>
                  <button
                    type="button"
                    onClick={() => {
                      sluit();
                      onKies(bestemming);
                    }}
                  >
                    {bestemming.naam}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </dialog>
    </>
  );
}
