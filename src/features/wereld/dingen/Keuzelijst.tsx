import { useEffect, useId, useRef } from 'react';
import type { Keuze } from '@/lib/3d/wereld/gebruik/maakGebruik';
import styles from './Keuzelijst.module.css';

interface Props {
  titel: string;
  keuzes: readonly Keuze[];
  onKies: (id: string) => void;
  onSluit: () => void;
}

/** Venster met keuzes; het staat open zolang het er is. */
export function Keuzelijst({ titel, keuzes, onKies, onSluit }: Props) {
  const venster = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => venster.current?.showModal(), []);
  const sluit = () => venster.current?.close();
  return (
    <dialog
      ref={venster}
      className={styles.lijst}
      aria-labelledby={id}
      onClose={onSluit}
      onClick={(event) => event.target === venster.current && sluit()}
    >
      <div className={styles.kop}>
        <h2 id={id}>{titel}</h2>
        <button type="button" className={styles.sluit} onClick={sluit}>Sluiten</button>
      </div>
      {keuzes.length === 0 && <p>Hier is verder niets te doen.</p>}
      <ul>
        {keuzes.map((keuze) => (
          <li key={keuze.id}>
            <button
              type="button"
              onClick={() => {
                sluit();
                onKies(keuze.id);
              }}
            >
              {keuze.naam}
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
