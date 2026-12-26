import styles from './Pauze.module.css';

interface Props {
  uitleg: string;
  terug: { label: string; onKlik: () => void };
  onOpnieuw: () => void;
}

/** Rustig scherm als iets even niet kan: het oog uit ons logo doet een dutje. */
export function Pauze({ uitleg, terug, onOpnieuw }: Props) {
  return (
    <div className={styles.pauze}>
      <svg viewBox="0 0 120 72" aria-hidden="true">
        <path className={styles.rail} d="M4 60h112" />
        <path className={styles.oog} d="M24 26c10 13 22 18 36 18s26-5 36-18" />
        <path className={styles.wimpers} d="M34 42l-6 8M60 48v10M86 42l6 8" />
        <circle className={styles.stip} cx="60" cy="14" r="8" />
      </svg>
      <p role="status">{uitleg}</p>
      <button type="button" className={styles.terug} onClick={terug.onKlik}>{terug.label}</button>
      <button type="button" className={styles.opnieuw} onClick={onOpnieuw}>Opnieuw proberen</button>
    </div>
  );
}
