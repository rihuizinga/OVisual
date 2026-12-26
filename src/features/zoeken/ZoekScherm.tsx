import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Zoekvraag } from '@/services/ov/types';
import { HalteInvoer } from './HalteInvoer';
import { leesRecent } from './recent';
import { RecenteReizen } from './RecenteReizen';
import { ReisoptiesInvoer } from './ReisoptiesInvoer';
import { TijdstipInvoer } from './TijdstipInvoer';
import { useZoekformulier } from './useZoekformulier';
import { LEEG_VELD, vatOptiesSamen, vatTijdSamen } from './zoekLogica';
import styles from './ZoekScherm.module.css';

interface Props {
  onZoek: (zoekvraag: Zoekvraag) => void;
}

interface UitklapProps {
  id: string;
  open: boolean;
  onWissel: () => void;
  children: ReactNode;
}

function Uitklapknop({ id, open, onWissel, children }: UitklapProps) {
  return (
    <button type="button" className={styles.uitklap} aria-expanded={open} aria-controls={id} onClick={onWissel}>{children}</button>
  );
}

export function ZoekScherm({ onZoek }: Props) {
  const { formulier, fouten, wijzig, kiesTijd, wissel, vanafNu, zetOpNu, zoek, bezig, zoekOpnieuw } = useZoekformulier(onZoek);
  const id = useId();
  const veldenlijst = useRef<HTMLFormElement>(null);
  // Zo leest een schermlezer de eerste fout voor, en staat de lijst met keuzes meteen open.
  useEffect(() => veldenlijst.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), [fouten]);
  const [geopend, setGeopend] = useState<'tijd' | 'opties' | null>(null);
  const open = (deel: 'tijd' | 'opties') => geopend === deel || Boolean(deel === 'tijd' ? fouten.tijdstip : fouten.vervoer);
  const wisselDeel = (deel: 'tijd' | 'opties') => setGeopend(open(deel) ? null : deel);
  const samenvatting = open('opties') ? '' : vatOptiesSamen(formulier.opties);

  return (
    <>
      <form
        ref={veldenlijst}
        noValidate
        className={styles.formulier}
        aria-label="Reis zoeken"
        onSubmit={(event) => {
          event.preventDefault();
          void zoek();
        }}
      >
        <div className={styles.traject}>
          <HalteInvoer label="Van" veld={formulier.van} fout={fouten.van} onWijzig={(van) => wijzig({ van })} />
          {formulier.via && (
            <HalteInvoer
              label="Via"
              veld={formulier.via}
              fout={fouten.via}
              onWijzig={(via) => wijzig({ via })}
              onVerwijder={() => wijzig({ via: null })}
            />
          )}
          <HalteInvoer label="Naar" veld={formulier.naar} fout={fouten.naar} onWijzig={(naar) => wijzig({ naar })} />
          <button type="button" className={styles.wissel} onClick={wissel} aria-label="Van en naar omwisselen">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 4v16m0 0-4-4m4 4 4-4M16 20V4m0 0-4 4m4-4 4 4" />
            </svg>
          </button>
        </div>
        <div className={styles.extra}>
          <Uitklapknop id={`${id}-tijd`} open={open('tijd')} onWissel={() => wisselDeel('tijd')}>
            {vanafNu ? 'Nu vertrekken' : vatTijdSamen(formulier)}
          </Uitklapknop>
          {!formulier.via && <button type="button" onClick={() => wijzig({ via: LEEG_VELD })}>+ Via</button>}
          <Uitklapknop id={`${id}-opties`} open={open('opties')} onWissel={() => wisselDeel('opties')}>
            Reisopties{samenvatting && `: ${samenvatting}`}
          </Uitklapknop>
        </div>
        <div id={`${id}-tijd`} hidden={!open('tijd')}>
          <TijdstipInvoer formulier={formulier} fout={fouten.tijdstip} onWijzig={kiesTijd} onNu={zetOpNu} />
        </div>
        <div id={`${id}-opties`} hidden={!open('opties')}>
          <ReisoptiesInvoer opties={formulier.opties} fout={fouten.vervoer} onWijzig={(opties) => wijzig({ opties })} />
        </div>
        <button type="submit" className={styles.zoek}>{bezig ? 'Even zoeken…' : 'Zoek reis'}</button>
      </form>
      <RecenteReizen reizen={leesRecent()} onKies={zoekOpnieuw} />
    </>
  );
}
