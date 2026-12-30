import type { Autometer } from '@/lib/3d/auto';
import styles from './Snelheidsmeter.module.css';

const [GEWOON_KMU, HARD_KMU] = [60, 120];
/** De wijzerplaat loopt van linksonder naar rechtsonder. */
const [BEGIN, BOOG] = [-120, 240];
const STREEPJES = 6;

interface Props {
  stand: Autometer;
  onHard: (aan: boolean) => void;
}

/** De snelheidsmeter. Tik erop om harder te mogen rijden, en nog eens om weer rustig te rijden. */
export function Snelheidsmeter({ stand: { kmu, hard, achteruit }, onHard }: Props) {
  const top = hard ? HARD_KMU : GEWOON_KMU;
  const hoek = BEGIN + BOOG * Math.min(1, kmu / top);
  return (
    <button
      type="button" className={styles.meter} data-kaart="" aria-pressed={hard} aria-label="Harder rijden" onClick={() => onHard(!hard)}
    >
      <svg viewBox="-50 -50 100 100" className={styles.plaat} aria-hidden="true">
        {Array.from({ length: STREEPJES + 1 }, (_, i) => (
          <line key={i} y1="-44" y2="-37" className={styles.streep} transform={`rotate(${BEGIN + (BOOG * i) / STREEPJES})`} />
        ))}
        <line y1="6" y2="-33" className={styles.wijzer} transform={`rotate(${hoek})`} />
        <circle r="4" className={styles.as} />
      </svg>
      <span className={styles.getal}>{achteruit ? 'R ' : ''}{kmu}</span>
      <span className={styles.eenheid}>km/u</span>
      <span className={styles.stand}>{hard ? 'Hard' : 'Rustig'}</span>
    </button>
  );
}
