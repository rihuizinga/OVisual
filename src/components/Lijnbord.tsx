import { leesbaarOp } from '@/lib/leesbaar';
import type { Etappe } from '@/services/ov/types';
import styles from './Lijnbord.module.css';

const BLAUW = '#0d1b4c';

/** Naam van een rit; bus, tram en metro krijgen hun lijnnummer in de kleur van de lijn. */
export function Lijnbord({ etappe: { naam, lijn } }: { etappe: Pick<Etappe, 'naam' | 'lijn'> }) {
  if (!lijn) return naam;
  const kleur = lijn.kleur ?? BLAUW;
  return (
    <span className={styles.lijn}>
      {naam} <b style={{ background: kleur, color: leesbaarOp(kleur) }}>{lijn.nummer}</b>
    </span>
  );
}
