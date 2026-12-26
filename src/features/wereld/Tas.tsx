import { useState } from 'react';
import type { Keuze } from '@/lib/3d/wereld/gebruik/maakGebruik';
import { Keuzelijst } from './Keuzelijst';
import styles from './Loopstand.module.css';

interface Props {
  inhoud: readonly Keuze[];
  onNeem: (id: string) => void;
  metKnoppen: boolean;
}

/** Eten en drinken dat je hebt gekocht; er is alleen een knop als er iets in je tas zit. */
export function Tas({ inhoud, onNeem, metKnoppen }: Props) {
  const [open, setOpen] = useState(false);
  if (inhoud.length === 0 && !open) return null;
  return (
    <div className={metKnoppen ? styles.hoog : undefined}>
      <button
        type="button"
        className={`${styles.rond} ${styles.tas}`}
        aria-label="Eten uit je tas"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14l-1 11H6zM9 11V7a3 3 0 0 1 6 0v4" /></svg>
      </button>
      {open && <Keuzelijst titel="In je tas" keuzes={inhoud} onKies={onNeem} onSluit={() => setOpen(false)} />}
    </div>
  );
}
