import { DrukteIndicator } from '@/components/DrukteIndicator';
import { Tijd } from '@/components/Tijd';
import { duur } from '@/lib/nederlandseTijd';
import type { Reis } from '@/services/ov/types';
import styles from './ReisKaart.module.css';
import { overstappen } from './reisLogica';

interface Props {
  reis: Reis;
  onKies: (reis: Reis) => void;
}

export function ReisKaart({ reis, onKies }: Props) {
  const vertrek = reis.etappes[0]!.vertrek;
  const aankomst = reis.etappes.at(-1)!.aankomst;

  return (
    <button
      type="button"
      className={`${styles.kaart} ${reis.haalbaar ? '' : styles.vervalt}`}
      onClick={() => onKies(reis)}
    >
      <span className={styles.tijden}>
        <span className="alleen-voorlezen">Vertrek </span>
        <Tijd moment={vertrek} />
        <span aria-hidden="true">→</span>
        <span className="alleen-voorlezen">, aankomst </span>
        <Tijd moment={aankomst} />
        <span className="alleen-voorlezen">, reistijd </span>
        <span className={styles.duur}>{duur(reis.duurMinuten)}</span>
      </span>
      {reis.melding && <strong className={styles.melding}>{reis.melding}</strong>}
      <span className={styles.ritten}>
        {reis.etappes.map((etappe, i) => (
          <span key={i} className={styles.rit}>{etappe.naam}</span>
        ))}
        {vertrek.spoor && <span className={vertrek.spoorGewijzigd ? styles.gewijzigd : ''}>Spoor {vertrek.spoor}</span>}
      </span>
      {overstappen(reis).map(({ halte, minuten }) => (
        <span key={halte} className={styles.overstap}>
          Overstap {halte}, {minuten} min
        </span>
      ))}
      <DrukteIndicator drukte={reis.drukte} />
    </button>
  );
}
