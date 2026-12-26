import styles from './Menu.module.css';

/** Voor wie liever op pijlen drukt dan veegt. */
export function Loopknoppenkeuze({ aan, onWissel }: { aan: boolean; onWissel: () => void }) {
  return (
    <button type="button" className={styles.rij} aria-pressed={aan} onClick={onWissel}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
      </svg>
      Loopknoppen
    </button>
  );
}
