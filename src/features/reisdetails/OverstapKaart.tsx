import type { Etappe } from '@/services/ov/types';
import { overstapinfo } from './detailLogica';
import styles from './OverstapKaart.module.css';

interface Props {
  aankomst: Etappe;
  vertrek: Etappe;
  onPlattegrond: () => void;
}

export function OverstapKaart({ aankomst, vertrek, onPlattegrond }: Props) {
  const { minuten, oordeel } = overstapinfo(aankomst, vertrek);
  const [van, naar] = [aankomst.aankomst.spoor, vertrek.vertrek.spoor];
  return (
    <div className={`${styles.overstap} ${styles[oordeel]}`}>
      <p>
        <strong>{oordeel === 'gemist' ? 'Overstap niet haalbaar' : `${minuten} min overstappen`}</strong>
        {oordeel === 'krap' && ' (krap)'}
        {van && naar && <span>{van === naar ? `Zelfde spoor, ${naar}` : `Van spoor ${van} naar spoor ${naar}`}</span>}
      </p>
      <button type="button" onClick={onPlattegrond}>Plattegrond</button>
    </div>
  );
}
