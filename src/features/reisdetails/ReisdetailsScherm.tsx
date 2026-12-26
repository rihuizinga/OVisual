import { Fragment, useCallback } from 'react';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { duur, klok } from '@/lib/nederlandseTijd';
import { useNu } from '@/lib/useNu';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Etappe, Reis, Stopmoment, Zoekvraag } from '@/services/ov/types';
import { EtappeKaart } from './EtappeKaart';
import { NuKaart } from './NuKaart';
import { reisfase } from './nuLogica';
import { OverstapKaart } from './OverstapKaart';
import { Reismelding } from './Reismelding';
import styles from './ReisdetailsScherm.module.css';

interface Props {
  reis: Reis;
  zoekvraag: Zoekvraag;
  onTerug: () => void;
  onInstaphulp: (etappe: Etappe) => void;
  onVolg: (etappe: Etappe, etappes: Etappe[]) => void;
  onRijdMee: (etappe: Etappe) => void;
  /** Wijst in het camerabeeld naar het spoor van deze stop. */
  onWijzer: (stop: Stopmoment) => void;
  /** Met de vorige etappe erbij toont 3D de looproute van de overstap. */
  on3d: (etappe: Etappe, vorige?: Etappe) => void;
  onPlattegrond: (stop: Stopmoment, vorige?: Stopmoment) => void;
}

const VERVERS_MS = 60_000;

export function ReisdetailsScherm({
  reis: gekozen, zoekvraag, onTerug, onInstaphulp, onVolg, onRijdMee, onWijzer, on3d, onPlattegrond,
}: Props) {
  const nu = useNu(30_000);
  const haal = useCallback((signal: AbortSignal) => ovService.planReis(zoekvraag, signal), [zoekvraag]);
  const { data, fout } = useOphalen(haal, VERVERS_MS);
  const reis = data?.find(({ id }) => id === gekozen.id) ?? gekozen;
  const { etappes } = reis;
  const fase = reisfase(reis, nu);
  const [begin, eind] = [etappes[0]!.vertrek, etappes.at(-1)!.aankomst];

  return (
    <section>
      <Schermkop titel={`${begin.halte} naar ${eind.halte}`} onTerug={onTerug}>
        <p className={styles.samenvatting}>{`${klok(begin.verwacht)} – ${klok(eind.verwacht)}, ${duur(reis.duurMinuten)}`}</p>
      </Schermkop>
      <div className={styles.lijst}>
        <Reismelding reis={reis} onAndere={onTerug} />
        {fout && <Melding soort="fout">Verversen lukt nu niet. Tijden kunnen verouderd zijn.</Melding>}
        {fase && (
          <NuKaart
            fase={fase}
            onInstaphulp={() => onInstaphulp(fase.etappe)}
            onWijzer={() => onWijzer(fase.etappe.vertrek)}
            onRijdMee={() => onRijdMee(fase.etappe)}
            onRoute={() => on3d(fase.etappe, fase.soort === 'overstap' ? fase.vorige : undefined)}
          />
        )}
        {etappes.map((etappe, i) => (
          <Fragment key={`${etappe.ritnummer}-${etappe.vertrek.halteId}`}>
            {i > 0 && (
              <OverstapKaart
                aankomst={etappes[i - 1]!}
                vertrek={etappe}
                zonderTrappen={zoekvraag.opties.zonderTrappen}
                onPlattegrond={() => onPlattegrond(etappe.vertrek, etappes[i - 1]!.aankomst)}
                on3d={() => on3d(etappe, etappes[i - 1])}
              />
            )}
            <EtappeKaart
              etappe={etappe}
              nu={nu}
              onInstaphulp={() => onInstaphulp(etappe)}
              onVolg={() => onVolg(etappe, etappes)}
              on3d={() => on3d(etappe)}
              onRijdMee={() => onRijdMee(etappe)}
            />
          </Fragment>
        ))}
        <div className={styles.stations}>
          {[begin, eind].map((stop) => (
            <button key={stop.halteId} type="button" onClick={() => onPlattegrond(stop)}>
              Plattegrond {stop.halte}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
