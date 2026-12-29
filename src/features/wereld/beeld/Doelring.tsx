import styles from './Laadscherm.module.css';

const CIRKEL = { cx: 50, cy: 50, r: 44, pathLength: 100 };

/** Eén ring om de speld die volloopt; `vol` gaat van 0 tot 1. */
export function Doelring({ vol }: { vol: number }) {
  return (
    <div className={styles.ring} aria-hidden="true">
      <span className={styles.golf} />
      <svg viewBox="0 0 100 100">
        <circle className={styles.rand} {...CIRKEL} />
        <circle className={styles.baan} {...CIRKEL} />
        <circle className={styles.vulling} {...CIRKEL} strokeDasharray="100 100" strokeDashoffset={100 - vol * 100} />
      </svg>
      <svg className={styles.speld} viewBox="0 0 40 54">
        <path d="M20 52C14 40 3 31 3 19a17 17 0 0 1 34 0c0 12-11 21-17 33z" />
        <circle cx="20" cy="19" r="6.5" />
      </svg>
    </div>
  );
}
