import { useSyncExternalStore } from 'react';
import type { Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import styles from './Wereld.module.css';

/** Zet alle geluid van de wereld aan of uit; je keuze blijft bewaard op dit toestel. */
export function Geluidknop({ geluid }: { geluid: Pick<Wereld['geluid'], 'stand' | 'volg' | 'zetStil'> }) {
  const { stil } = useSyncExternalStore(geluid.volg, geluid.stand);
  return (
    <button
      type="button"
      className={`${styles.wissel} ${styles.geluid}`}
      aria-pressed={!stil}
      aria-label="Geluid"
      onClick={() => geluid.zetStil(!stil)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" />
        <path d={stil ? 'M16 9.5l5 5M21 9.5l-5 5' : 'M15.5 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11'} />
      </svg>
    </button>
  );
}
