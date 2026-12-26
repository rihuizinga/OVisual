import { useState } from 'react';
import { VRAGEN, type Vraag } from '@/lib/3d/mensen/gesprekken';
import type { Gesprekstand } from '@/lib/3d/mensen/ondertitels';
import styles from './Gesprek.module.css';

interface Props {
  stand: Gesprekstand;
  onVraag: (vraag: Vraag) => void;
}

/** Ondertitels van wat er om je heen gezegd wordt, en een praatje als iemand dichtbij staat. */
export function Gesprek({ stand: { regel, kanPraten }, onVraag }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className={styles.gesprek}>
      <p role="status" className={styles.regel} hidden={!regel}>
        {regel && <><strong>{regel.wie}</strong> {regel.tekst}</>}
      </p>
      {kanPraten && !open && (
        <button type="button" onClick={() => setOpen(true)}>Maak een praatje</button>
      )}
      {kanPraten && open && (
        <div className={styles.vragen} role="group" aria-label="Wat wil je vragen?">
          {VRAGEN.map((vraag) => (
            <button
              key={vraag}
              type="button"
              onClick={() => {
                onVraag(vraag);
                setOpen(false);
              }}
            >
              {vraag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
