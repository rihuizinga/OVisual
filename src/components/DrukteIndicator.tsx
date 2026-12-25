import type { Drukte } from '@/services/ov/types';
import styles from './DrukteIndicator.module.css';

const NIVEAU: Record<Drukte, number> = { onbekend: 0, rustig: 1, gemiddeld: 2, druk: 3 };
const TEKST: Record<Drukte, string> = {
  onbekend: 'Drukte onbekend',
  rustig: 'Rustig',
  gemiddeld: 'Gemiddeld druk',
  druk: 'Druk',
};

/** Verwachte drukte, geen live meting. */
export function DrukteIndicator({ drukte }: { drukte: Drukte }) {
  return (
    <span className={styles.drukte} title="Verwachte drukte">
      <svg viewBox="0 0 36 16" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <g key={i} className={i < NIVEAU[drukte] ? styles.vol : styles.leeg} transform={`translate(${i * 12} 0)`}>
            <circle cx="6" cy="4" r="3" />
            <path d="M1 15c0-4 2-6 5-6s5 2 5 6z" />
          </g>
        ))}
      </svg>
      {TEKST[drukte]}
    </span>
  );
}
