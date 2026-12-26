import { useId, useRef, type ReactNode } from 'react';
import { BRON } from '@/lib/bronnen';
import styles from './Uitleg.module.css';

interface Props {
  titel: string;
  children: ReactNode;
  /** Makers van de gegevens op dit scherm; hun licenties vragen om vermelding. */
  bronnen?: string[];
}

/** Vraagteken in de hoek, voor wie meer wil weten. De schermen zelf blijven leeg. */
export function Uitleg({ titel, children, bronnen = [] }: Props) {
  const venster = useRef<HTMLDialogElement>(null);
  const titelId = useId();
  const open = () => venster.current?.showModal();
  const sluit = () => venster.current?.close();

  return (
    <>
      <button type="button" className={styles.vraag} aria-label="Uitleg" aria-haspopup="dialog" onClick={open}>
        <span aria-hidden="true">?</span>
      </button>
      <dialog
        ref={venster}
        className={styles.venster}
        aria-labelledby={titelId}
        // Een tik naast het venster komt op de dialog zelf aan.
        onClick={(event) => event.target === venster.current && sluit()}
      >
        <div className={styles.inhoud}>
          <h2 id={titelId}>{titel}</h2>
          {children}
          {bronnen.length > 0 && <p className={styles.bronnen}>Met gegevens van {bronnen.join(', ')}.</p>}
          {bronnen.includes(BRON.weer) && (
            <p className={styles.bronnen}>
              Het weer vraagt je toestel soms zelf op bij Open-Meteo. Dan sturen we de plek van het station mee, niet die van jou.
            </p>
          )}
          <button type="button" className={styles.sluit} onClick={sluit}>Begrepen</button>
        </div>
      </dialog>
    </>
  );
}
