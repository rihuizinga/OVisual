import { klok } from '@/lib/nederlandseTijd';
import type { Ritmelding } from './ritverloop';
import styles from './MeerijdenScherm.module.css';

function afstandTekst(km: number): string {
  if (km < 1) return `${Math.max(100, Math.round(km * 10) * 100)} m`;
  return `${km.toLocaleString('nl-NL', { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
}

/** Snelheid, volgende stop en of de plek gemeten is. */
export function RitPaneel({ melding: { kmPerUur, volgende, station, live } }: { melding: Ritmelding }) {
  return (
    <div className={styles.paneel}>
      <p className={styles.snelheid}>
        <strong>{kmPerUur}</strong> km/u
        <span className={live ? styles.live : styles.gepland}>{live ? 'Live' : 'Volgens dienstregeling'}</span>
      </p>
      <p>
        {station && `Nu op ${station}. `}
        {volgende
          ? `Volgende stop ${volgende.naam}, ${afstandTekst(volgende.km)}, ${klok(new Date(volgende.tijd).toISOString())}`
          : 'Eindpunt van je rit'}
      </p>
    </div>
  );
}
