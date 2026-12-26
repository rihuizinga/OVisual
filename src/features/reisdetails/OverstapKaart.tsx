import { looptekst, PIJL } from '@/lib/looptekst';
import { useLooproute } from '@/services/ov/useLooproute';
import { overstapinfo } from './detailLogica';
import styles from './OverstapKaart.module.css';
import { looptijd, type Reisdeel } from './reisdelen';

interface Props {
  deel: Reisdeel & { vorige: NonNullable<Reisdeel['vorige']> };
  zonderTrappen: boolean;
  onPlattegrond: () => void;
  on3d: () => void;
  onKaart: () => void;
}

export function OverstapKaart({ deel: { vorige, rit, loop }, zonderTrappen, onPlattegrond, on3d, onKaart }: Props) {
  const { minuten, oordeel } = overstapinfo(vorige, rit, loop);
  const [van, naar] = [vorige.aankomst.spoor, rit.vertrek.spoor];
  const opStation = vorige.soort === 'trein' && rit.soort === 'trein' && vorige.aankomst.halteId === rit.vertrek.halteId;
  const wisselt = opStation && van && naar && van !== naar;
  const { route } = useLooproute(wisselt ? { station: rit.vertrek.halteId, van, naar, zonderTrappen } : null);
  const metLift = route?.stappen.some(({ soort }) => soort === 'lift');

  return (
    <div className={`${styles.overstap} ${styles[oordeel]}`}>
      <p>
        <strong>{oordeel === 'gemist' ? 'Overstap niet haalbaar' : `${minuten} min overstappen`}</strong>
        {oordeel === 'krap' && ' (krap)'}
        {opStation && van && naar && <span>{van === naar ? `Zelfde spoor, ${naar}` : `Van spoor ${van} naar spoor ${naar}`}</span>}
        {!opStation && loop && <span>{looptijd(loop)} naar de {rit.soort} bij {rit.vertrek.halte}</span>}
        {!opStation && !loop && <span>Je stapt over bij dezelfde halte</span>}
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
      {opStation && zonderTrappen && van !== naar && (
        <p><span>{metLift ? 'Of de lift nu werkt, weten we niet.' : 'Of hier een lift is, weten we niet.'}</span></p>
      )}
      <div className={styles.acties}>
        {opStation && <button type="button" onClick={onPlattegrond}>{route ? 'Route op plattegrond' : 'Plattegrond'}</button>}
        {opStation && <button type="button" onClick={on3d}>{route ? 'Route in 3D' : 'Station in 3D'}</button>}
        {!opStation && loop && <button type="button" onClick={onKaart}>Looproute op kaart</button>}
      </div>
    </div>
  );
}
