import type { Moment } from '@/services/ov/types';
import styles from './TijdstipInvoer.module.css';
import type { Formulier } from './zoekLogica';

interface Props {
  formulier: Formulier;
  fout?: string;
  onWijzig: (wijziging: Partial<Formulier>) => void;
  onNu: () => void;
}

const MOMENTEN: { waarde: Moment; label: string }[] = [
  { waarde: 'vertrek', label: 'Vertrek' },
  { waarde: 'aankomst', label: 'Aankomst' },
];

export function TijdstipInvoer({ formulier, fout, onWijzig, onNu }: Props) {
  return (
    <fieldset className={styles.tijdstip}>
      <legend>Wanneer</legend>
      <div className={styles.momenten}>
        {MOMENTEN.map(({ waarde, label }) => (
          <label key={waarde}>
            <input
              type="radio"
              name="moment"
              checked={formulier.moment === waarde}
              onChange={() => onWijzig({ moment: waarde })}
            />
            {label}
          </label>
        ))}
      </div>
      <div className={styles.velden}>
        <input
          type="date"
          aria-label="Datum"
          aria-invalid={Boolean(fout)}
          value={formulier.datum}
          onChange={(event) => onWijzig({ datum: event.target.value })}
        />
        <input type="time" aria-label="Tijd" value={formulier.tijd} onChange={(event) => onWijzig({ tijd: event.target.value })} />
        <button type="button" onClick={onNu}>Nu</button>
      </div>
      {fout && <p role="alert" className={styles.fout}>{fout}</p>}
    </fieldset>
  );
}
