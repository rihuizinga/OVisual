import styles from './Laadscherm.module.css';

const [STRAAL, OPENING] = [44, 5];

/** Een ring van losse stukken om de speld, één per stap. */
export function Doelring({ standen }: { standen: readonly string[] }) {
  const stuk = 100 / standen.length;
  return (
    <div className={styles.ring} aria-hidden="true">
      <span className={styles.golf} />
      <svg viewBox="0 0 100 100">
        <circle className={styles.rand} cx="50" cy="50" r={STRAAL} />
        {standen.map((stand, i) => (
          <circle
            key={i}
            data-stand={stand}
            cx="50"
            cy="50"
            r={STRAAL}
            pathLength="100"
            strokeDasharray={`${stuk - OPENING} 100`}
            strokeDashoffset={-(i * stuk + OPENING / 2)}
          />
        ))}
      </svg>
      <svg className={styles.speld} viewBox="0 0 40 54">
        <path d="M20 52C14 40 3 31 3 19a17 17 0 0 1 34 0c0 12-11 21-17 33z" />
        <circle cx="20" cy="19" r="6.5" />
      </svg>
    </div>
  );
}
