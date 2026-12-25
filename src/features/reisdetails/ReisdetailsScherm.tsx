import { Fragment, useCallback } from 'react';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { duur, klok } from '@/lib/nederlandseTijd';
import { useNu } from '@/lib/useNu';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Etappe, Reis, Stopmoment, Zoekvraag } from '@/services/ov/types';
import { EtappeKaart } from './EtappeKaart';
import { OverstapKaart } from './OverstapKaart';
import styles from './ReisdetailsScherm.module.css';

interface Props {
  reis: Reis;
  zoekvraag: Zoekvraag;
  onTerug: () => void;
  onInstaphulp: (etappe: Etappe) => void;
  onVolg: (etappe: Etappe) => void;
  onPlattegrond: (stop: Stopmoment, sporen: string[]) => void;
}

const VERVERS_MS = 60_000;

export function ReisdetailsScherm({ reis: gekozen, zoekvraag, onTerug, onInstaphulp, onVolg, onPlattegrond }: Props) {
  const nu = useNu(30_000);
  const haal = useCallback((signal: AbortSignal) => ovService.planReis(zoekvraag, signal), [zoekvraag]);
  const { data, fout } = useOphalen(haal, VERVERS_MS);
  const reis = data?.find(({ id }) => id === gekozen.id) ?? gekozen;
  const { etappes } = reis;
  const [begin, eind] = [etappes[0]!.vertrek, etappes.at(-1)!.aankomst];

  function toonPlattegrond(stop: Stopmoment, vorige?: Stopmoment) {
    onPlattegrond(stop, [vorige?.spoor, stop.spoor].filter((spoor) => typeof spoor === 'string'));
  }

  return (
    <section>
      <Schermkop titel={`${begin.halte} naar ${eind.halte}`} onTerug={onTerug}>
        <p className={styles.samenvatting}>
          {klok(begin.verwacht)} – {klok(eind.verwacht)}, {duur(reis.duurMinuten)} uur
        </p>
      </Schermkop>
      <div className={styles.lijst}>
        {reis.melding && <Melding soort="fout">{reis.melding}</Melding>}
        {fout && <Melding soort="fout">Verversen lukt nu niet. Tijden kunnen verouderd zijn.</Melding>}
        {etappes.map((etappe, i) => (
          <Fragment key={`${etappe.ritnummer}-${etappe.vertrek.halteId}`}>
            {i > 0 && (
              <OverstapKaart aankomst={etappes[i - 1]!} vertrek={etappe} onPlattegrond={() => toonPlattegrond(etappe.vertrek, etappes[i - 1]!.aankomst)} />
            )}
            <EtappeKaart etappe={etappe} nu={nu} onInstaphulp={() => onInstaphulp(etappe)} onVolg={() => onVolg(etappe)} />
          </Fragment>
        ))}
        <div className={styles.stations}>
          {[begin, eind].map((stop) => (
            <button key={stop.halteId} type="button" onClick={() => toonPlattegrond(stop)}>
              Plattegrond {stop.halte}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
