import { Spoorbord } from '@/components/Spoorbord';
import { Tijd } from '@/components/Tijd';
import type { Vertrek } from '@/services/ov/types';
import styles from './Vertrekken.module.css';

const treinnaam = ({ naam, bestemming }: Vertrek) => `${naam} naar ${bestemming}`;

interface Kaartgegevens {
  vertrek: Vertrek;
  /** De trein staat er, dus je kunt binnen rondlopen. */
  binnenkijken: boolean;
  onSluit: () => void;
  onStapIn: () => void;
}

/** Wat je ziet als je in 3D op een trein of bord tikt. */
export function Vertrekkaart({ vertrek, binnenkijken, onSluit, onStapIn }: Kaartgegevens) {
  const { via, spoor, spoorGewijzigd, vervalt, meldingen, opStation } = vertrek;
  return (
    <section className={styles.kaart} role="status" aria-label="Gekozen trein">
      <div className={styles.kop}>
        <h2>{treinnaam(vertrek)}</h2>
        {spoor && <Spoorbord spoor={spoor} gewijzigd={spoorGewijzigd} />}
        <button type="button" onClick={onSluit} aria-label="Sluiten">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <p><Tijd moment={vertrek} />{opStation && ' · staat klaar'}</p>
      {via.length > 0 && <p className={styles.zacht}>via {via.join(', ')}</p>}
      {(vervalt || meldingen.length > 0) && <p className={styles.fout}>{meldingen.join('. ') || 'Rijdt niet'}</p>}
      {binnenkijken && <button type="button" className={styles.stap} onClick={onStapIn}>Kijk binnen</button>}
    </section>
  );
}

/** Dezelfde treinen als lijst, voor wie het 3D-beeld niet kan zien of bedienen. */
export function Vertreklijst({ vertrekken }: { vertrekken: Vertrek[] }) {
  if (vertrekken.length === 0) return null;
  return (
    <details className={styles.lijst}>
      <summary>Alle treinen op dit station</summary>
      <ul>
        {vertrekken.map((vertrek) => (
          <li key={`${vertrek.rit}-${vertrek.gepland}`}>
            <Tijd moment={vertrek} />
            <span>
              {treinnaam(vertrek)}
              {vertrek.meldingen.length > 0 && <small>{vertrek.meldingen.join('. ')}</small>}
            </span>
            {vertrek.spoor && <Spoorbord spoor={vertrek.spoor} gewijzigd={vertrek.spoorGewijzigd} />}
          </li>
        ))}
      </ul>
    </details>
  );
}
