import styles from './Logo.module.css';

/** Twee rails die samen een oog vormen, met jou als gele stip in het midden. */
export function Logo() {
  return (
    <span className={styles.logo}>
      <svg viewBox="6 9 52 46" aria-hidden="true">
        <path className={styles.wimpers} d="M19.5 22.5 16 17M32 18.5V12M44.5 22.5 48 17" />
        <path d="M8.5 36C16 24.5 23 20.5 32 20.5S48 24.5 55.5 36C48 47.5 41 51.5 32 51.5S16 47.5 8.5 36Z" />
        <circle cx="32" cy="36" r="8" />
      </svg>
      OVisual
    </span>
  );
}
