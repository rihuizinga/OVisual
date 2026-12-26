import { useCallback } from 'react';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { duur, klok } from '@/lib/nederlandseTijd';
import { useNu } from '@/lib/useNu';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Reis, Stopmoment, Zoekvraag } from '@/services/ov/types';
import { NuKaart } from './NuKaart';
import { reisfase } from './nuLogica';
import { Reismelding } from './Reismelding';
import { Reisverloop, type Reisacties } from './Reisverloop';
import styles from './ReisdetailsScherm.module.css';

interface Props extends Reisacties {
  reis: Reis;
  zoekvraag: Zoekvraag;
  onTerug: () => void;
  /** Wijst in het camerabeeld naar het spoor van deze stop. */
  onWijzer: (stop: Stopmoment) => void;
}

const VERVERS_MS = 60_000;

export function ReisdetailsScherm({ reis: gekozen, zoekvraag, onTerug, onWijzer, ...acties }: Props) {
  const nu = useNu(30_000);
  const haal = useCallback((signal: AbortSignal) => ovService.planReis(zoekvraag, signal), [zoekvraag]);
  const { data, fout } = useOphalen(haal, VERVERS_MS);
  const reis = data?.find(({ id }) => id === gekozen.id) ?? gekozen;
  const { etappes } = reis;
  const fase = reisfase(reis, nu);
  const [begin, eind] = [etappes[0]!.vertrek, etappes.at(-1)!.aankomst];
  // Alleen van treinstations hebben we een plattegrond.
  const treinen = etappes.filter(({ soort }) => soort === 'trein');
  const stations = [treinen[0]?.vertrek, treinen.at(-1)?.aankomst].filter((stop) => stop !== undefined);

  return (
    <section>
      <Schermkop titel={`${zoekvraag.van.naam} naar ${zoekvraag.naar.naam}`} onTerug={onTerug}>
        <p className={styles.samenvatting}>{`${klok(begin.verwacht)} – ${klok(eind.verwacht)}, ${duur(reis.duurMinuten)}`}</p>
      </Schermkop>
      <div className={styles.lijst}>
        <Reismelding reis={reis} onAndere={onTerug} />
        {fout && <Melding soort="fout">Verversen lukt nu niet. Tijden kunnen verouderd zijn.</Melding>}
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
