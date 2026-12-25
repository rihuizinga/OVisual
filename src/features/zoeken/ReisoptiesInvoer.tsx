import { VERVOERSOORTEN, type Reisopties, type Vervoersoort } from '@/services/ov/types';
import styles from './ReisoptiesInvoer.module.css';
import { wisselVervoer } from './zoekLogica';

interface Props {
  opties: Reisopties;
  fout?: string;
  onWijzig: (opties: Reisopties) => void;
}

const VERVOER_LABELS: Record<Vervoersoort, string> = {
  trein: 'Trein',
  metro: 'Metro',
  tram: 'Tram',
  bus: 'Bus',
};

export function ReisoptiesInvoer({ opties, fout, onWijzig }: Props) {
  return (
    <fieldset className={styles.opties}>
      <legend>Reizen met</legend>
      <div className={styles.vervoer}>
        {VERVOERSOORTEN.map((soort) => (
          <label key={soort}>
            <input
              type="checkbox"
              checked={opties.vervoer.includes(soort)}
              onChange={() => onWijzig(wisselVervoer(opties, soort))}
            />
            {VERVOER_LABELS[soort]}
          </label>
        ))}
      </div>
      {fout && <p role="alert" className={styles.fout}>{fout}</p>}
      <label>
        <input
          type="checkbox"
          checked={opties.zonderTrappen}
          onChange={(event) => onWijzig({ ...opties, zonderTrappen: event.target.checked })}
        />
        Zonder trappen
      </label>
      <label>
        <input
          type="checkbox"
          checked={opties.extraOverstaptijd}
          onChange={(event) => onWijzig({ ...opties, extraOverstaptijd: event.target.checked })}
        />
        Extra overstaptijd
      </label>
    </fieldset>
  );
}
