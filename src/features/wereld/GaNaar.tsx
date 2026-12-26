import { useId, useRef } from 'react';
import type { Bestemming } from './bestemmingen';
import styles from './Wereld.module.css';

interface Props {
  bestemmingen: readonly Bestemming[];
  onKies: (bestemming: Bestemming) => void;
}

/** Kies een plek en je personage loopt er zelf heen; ook handig als vegen niet gaat. */
export function GaNaar({ bestemmingen, onKies }: Props) {
  const venster = useRef<HTMLDialogElement>(null);
  const titel = useId();
  const sluit = () => venster.current?.close();
  return (
    <>
      <button type="button" className={styles.gaNaar} aria-haspopup="dialog" onClick={() => venster.current?.showModal()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" />
          <circle cx="12" cy="10" r="2.2" />
        </svg>
        Loop naar
      </button>
      <dialog ref={venster} className={styles.lijst} aria-labelledby={titel} onClick={(event) => event.target === venster.current && sluit()}>
        <h2 id={titel}>Loop naar</h2>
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
        <button type="button" className={styles.sluit} onClick={sluit}>Sluiten</button>
      </dialog>
    </>
  );
}
