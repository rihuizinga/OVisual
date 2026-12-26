import { klok } from '@/lib/nederlandseTijd';
import type { Ritmelding } from '@/lib/3d/rit/ritverloop';
import styles from './MeerijdenScherm.module.css';

function afstandTekst(km: number): string {
  if (km < 1) return `${Math.max(100, Math.round(km * 10) * 100)} m`;
  return `${km.toLocaleString('nl-NL', { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
}

/** Zolang de rit nog moet beginnen. */
function vertrekTekst({ minuten, komtNog }: NonNullable<Ritmelding['vertrek']>, live: boolean): string {
  if (komtNog) return live ? 'Je trein komt eraan' : 'Je trein moet nog komen';
  return minuten > 0 ? `Vertrekt over ${minuten} min` : 'Vertrekt zo';
}

/** Snelheid of vertrektijd, volgende stop en of de plek gemeten is. */
export function RitPaneel({ melding: { kmPerUur, volgende, station, vertrek, live } }: { melding: Ritmelding }) {
  return (
    <div className={styles.paneel}>
      <p className={styles.snelheid}>
        {vertrek ? <strong>{vertrekTekst(vertrek, live)}</strong> : <><strong>{kmPerUur}</strong> km/u</>}
        <span className={live ? styles.live : styles.gepland}>{live ? 'Live' : 'Volgens dienstregeling'}</span>
      </p>
      <p>
        {vertrek && `Om ${klok(new Date(vertrek.tijd).toISOString())} uit ${vertrek.naam}. `}
        {station && !vertrek && `Nu op ${station}. `}
        {volgende
          ? `Volgende stop ${volgende.naam}, ${afstandTekst(volgende.km)}, ${klok(new Date(volgende.tijd).toISOString())}`
          : 'Eindpunt van je rit'}
      </p>
    </div>
  );
}
