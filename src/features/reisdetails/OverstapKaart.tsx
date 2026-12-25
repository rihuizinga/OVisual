import { looptekst, PIJL } from '@/lib/looptekst';
import { useLooproute } from '@/services/ov/useLooproute';
import type { Etappe } from '@/services/ov/types';
import { overstapinfo } from './detailLogica';
import styles from './OverstapKaart.module.css';

interface Props {
  aankomst: Etappe;
  vertrek: Etappe;
  zonderTrappen: boolean;
  onPlattegrond: () => void;
  on3d: () => void;
}

export function OverstapKaart({ aankomst, vertrek, zonderTrappen, onPlattegrond, on3d }: Props) {
  const { minuten, oordeel } = overstapinfo(aankomst, vertrek);
  const [van, naar] = [aankomst.aankomst.spoor, vertrek.vertrek.spoor];
  const wisselt = van && naar && van !== naar;
  const { route } = useLooproute(wisselt ? { station: vertrek.vertrek.halteId, van, naar, zonderTrappen } : null);

  return (
    <div className={`${styles.overstap} ${styles[oordeel]}`}>
      <p>
        <strong>{oordeel === 'gemist' ? 'Overstap niet haalbaar' : `${minuten} min overstappen`}</strong>
        {oordeel === 'krap' && ' (krap)'}
        {van && naar && <span>{van === naar ? `Zelfde spoor, ${naar}` : `Van spoor ${van} naar spoor ${naar}`}</span>}
      </p>
      {route && (
        <ol className={styles.route}>
          {route.stappen.map((stap, i) => (
            <li key={i}>
              <span aria-hidden="true" className={stap.soort === 'lopen' ? styles.lopen : styles.trap}>
                {stap.richting ? PIJL[stap.richting] : ''}
              </span>
              {looptekst(stap)}
              {i === route.stappen.length - 1 && ` naar spoor ${naar}`}
            </li>
          ))}
        </ol>
      )}
      <div className={styles.acties}>
        <button type="button" onClick={onPlattegrond}>{route ? 'Route op plattegrond' : 'Plattegrond'}</button>
        <button type="button" onClick={on3d}>{route ? 'Route in 3D' : 'Station in 3D'}</button>
      </div>
    </div>
  );
}
