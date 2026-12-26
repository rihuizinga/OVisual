import { useCallback, useEffect, useEffectEvent } from 'react';
import { Schermkop } from '@/components/Schermkop';
import { Verouderd } from '@/components/Verouderd';
import { useNu } from '@/lib/useNu';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Reis, Stopmoment, Zoekvraag } from '@/services/ov/types';
import { vatReisSamen } from './detailLogica';
import { NuKaart } from './NuKaart';
import { reisfase } from './nuLogica';
import { Reismelding } from './Reismelding';
import { Reisverloop, type Reisacties } from './Reisverloop';
import styles from './ReisdetailsScherm.module.css';

interface Props extends Reisacties {
  reis: Reis;
  /** Wanneer de tijden van `reis` zijn opgehaald. */
  moment: number;
  /** Nieuwere tijden voor dezelfde reis. */
  onVers: (vers: { reis: Reis; moment: number }) => void;
  zoekvraag: Zoekvraag;
  onTerug: () => void;
  /** Wijst in het camerabeeld naar het spoor van deze stop. */
  onWijzer: (stop: Stopmoment) => void;
}

const VERVERS_MS = 60_000;

export function ReisdetailsScherm({ reis, moment, onVers, zoekvraag, onTerug, onWijzer, ...acties }: Props) {
  const nu = useNu(30_000);
  const haal = useCallback((signal: AbortSignal) => ovService.planReis(zoekvraag, signal), [zoekvraag]);
  const { data, moment: opgehaald, fout, vernieuw } = useOphalen(haal, VERVERS_MS);
  const vers = data?.find(({ id }) => id === reis.id);
  const geefDoor = useEffectEvent(onVers);
  useEffect(() => {
    if (vers && opgehaald !== null) geefDoor({ reis: vers, moment: opgehaald });
  }, [vers, opgehaald]);
  const { etappes } = reis;
  const fase = reisfase(reis, nu);
  // Alleen van treinstations hebben we een plattegrond.
  const treinen = etappes.filter(({ soort }) => soort === 'trein');
  const stations = [treinen[0]?.vertrek, treinen.at(-1)?.aankomst].filter((stop) => stop !== undefined);

  return (
    <section>
      <Schermkop titel={`${zoekvraag.van.naam} naar ${zoekvraag.naar.naam}`} onTerug={onTerug}>
        <p className={styles.samenvatting}>{vatReisSamen(reis, nu)}</p>
      </Schermkop>
      <div className={styles.lijst}>
        <Reismelding reis={reis} onAndere={onTerug} />
        {(fout || (data && !vers)) && <Verouderd moment={moment} zonderReis={!fout} onOpnieuw={vernieuw} />}
        {fase && (
          <NuKaart
            fase={fase}
            onInstaphulp={() => acties.onInstaphulp(fase.etappe)}
            onWijzer={() => onWijzer(fase.etappe.vertrek)}
            onRijdMee={() => acties.onRijdMee(fase.etappe)}
            onKaart={() => acties.onVolg(fase.soort === 'lopen' ? fase.loop : fase.etappe, etappes)}
            onRoute={() => acties.on3d(fase.etappe, fase.soort === 'overstap' ? fase.vorige : undefined)}
          />
        )}
        <Reisverloop etappes={etappes} nu={nu} zonderTrappen={zoekvraag.opties.zonderTrappen} {...acties} />
        <div className={styles.stations}>
          {stations.map((stop) => (
            <button key={stop.halteId} type="button" onClick={() => acties.onPlattegrond(stop)}>
              Plattegrond {stop.halte}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
