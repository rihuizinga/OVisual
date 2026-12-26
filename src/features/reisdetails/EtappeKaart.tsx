import { DrukteIndicator } from '@/components/DrukteIndicator';
import { Lijnbord } from '@/components/Lijnbord';
import { Tijd } from '@/components/Tijd';
import type { Etappe } from '@/services/ov/types';
import { isLive } from './detailLogica';
import styles from './EtappeKaart.module.css';
import { StopRegel } from './StopRegel';
import { TreinstatusRegel } from './TreinstatusRegel';

interface Props {
  etappe: Etappe;
  nu: number;
  onInstaphulp: () => void;
  onVolg: () => void;
  on3d: () => void;
  onRijdMee: () => void;
}

export function EtappeKaart({ etappe, nu, onInstaphulp, onVolg, on3d, onRijdMee }: Props) {
  const { vertrek, aankomst, tussenstops, ritnummer } = etappe;
  const isTrein = etappe.soort === 'trein' && ritnummer !== null;
  const rijdt = isTrein && !etappe.vervalt;
  const live = rijdt && isLive(vertrek.verwacht, nu);

  return (
    <article className={styles.kaart}>
      <StopRegel stop={vertrek} isTrein={etappe.soort === 'trein'} />
      <div className={styles.rit}>
        <p>
          <Lijnbord etappe={etappe} /> {ritnummer}
          {etappe.richting && <span className={styles.zacht}> richting {etappe.richting}</span>}
        </p>
        {etappe.vervalt && <strong className={styles.gewijzigd}>Deze rit vervalt</strong>}
        {live && <TreinstatusRegel rit={ritnummer} station={vertrek.halteId} vertrek={vertrek.verwacht} />}
        {rijdt && etappe.drukte !== 'onbekend' && <DrukteIndicator drukte={etappe.drukte} />}
        {tussenstops.length > 0 && (
          <details>
            <summary>{tussenstops.length} tussenstop{tussenstops.length > 1 && 's'}</summary>
            <ul>
              {tussenstops.map((stop) => (
                <li key={`${stop.halteId}-${stop.gepland}`}><Tijd moment={stop} /> {stop.halte}</li>
              ))}
            </ul>
          </details>
        )}
        {!isTrein && !etappe.vervalt && (
          <div className={styles.acties}>
            <button type="button" onClick={onVolg}>Bekijk op kaart</button>
          </div>
        )}
        {rijdt && (
          <details className={styles.meer}>
            <summary>Bekijk je trein<span className="alleen-voorlezen">, {etappe.naam} {ritnummer}</span></summary>
            <div className={styles.acties}>
              <button type="button" onClick={onInstaphulp}>Trein en perron</button>
              <button type="button" onClick={on3d}>Bekijk in 3D</button>
              {live && <button type="button" onClick={onRijdMee}>Rijd mee</button>}
              {live && <button type="button" onClick={onVolg}>Volg op kaart</button>}
            </div>
          </details>
        )}
      </div>
      <StopRegel stop={aankomst} isTrein={etappe.soort === 'trein'} />
      {etappe.uitstapzijde && (
        <p className={styles.uitstap}>Uitstappen aan de {etappe.uitstapzijde === 'links' ? 'linkerkant' : 'rechterkant'}</p>
      )}
    </article>
  );
}
