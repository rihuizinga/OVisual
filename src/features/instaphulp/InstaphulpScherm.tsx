import { useCallback, useState } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Etappe } from '@/services/ov/types';
import styles from './InstaphulpScherm.module.css';
import { Loopadvies } from './Loopadvies';
import { geldigRijtuig, type Rijtuigkeuze } from './perronLogica';
import { TreinTekening } from './TreinTekening';

interface Props {
  etappe: Etappe;
  zonderTrappen: boolean;
  onTerug: () => void;
}

const VERVERS_MS = 60_000;

export function InstaphulpScherm({ etappe, zonderTrappen, onTerug }: Props) {
  const [plek, setPlek] = useState<'vertrek' | 'aankomst'>('vertrek');
  const [keuze, setKeuze] = useState<Rijtuigkeuze | null>(null);
  const stop = etappe[plek];
  const haal = useCallback(
    (signal: AbortSignal) => ovService.treinOpPerron(etappe.ritnummer!, stop.halteId, stop.gepland, signal),
    [etappe.ritnummer, stop.halteId, stop.gepland],
  );
  const { data: trein, fout, bezig, vernieuw } = useOphalen(haal, VERVERS_MS);
  const rijtuig = trein ? geldigRijtuig(keuze, trein, plek) : null;

  return (
    <section className={styles.scherm}>
      <Schermkop titel={`${etappe.naam} ${etappe.ritnummer}`} onTerug={onTerug} />
      <div className={styles.tabs} role="group" aria-label="Kies een station">
        {(['vertrek', 'aankomst'] as const).map((tab) => (
          <button key={tab} type="button" aria-pressed={plek === tab} onClick={() => setPlek(tab)}>
            <small>{tab === 'vertrek' ? 'Instappen' : 'Uitstappen'}</small>
            {etappe[tab].halte}
          </button>
        ))}
      </div>
      {bezig && !trein && <Laden wat="Trein laden" />}
      {fout && <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>Treingegevens laden lukt nu niet.</Melding>}
      {!bezig && !fout && !trein && (
        <Melding>De samenstelling van deze trein is nog niet bekend. Kijk vlak voor vertrek opnieuw.</Melding>
      )}
      {trein && (
        <>
          <p className={styles.feiten}>
            {stop.spoor && `Spoor ${stop.spoor}, `}trein van ongeveer {trein.lengteMeters} meter
          </p>
          <TreinTekening
            trein={trein}
            gekozen={rijtuig}
            onKies={(nummer) => setKeuze(nummer === null ? null : { nummer, plek, vanafVoorkant: trein.voorkant !== null })}
          />
          <p className={styles.uitleg}>
            {rijtuig ? `Je zit in rijtuig ${rijtuig}.` : 'Tik op het rijtuig waar je zit of wilt instappen.'}{' '}
            {trein.voorkant && 'Rijtuig 1 is de voorkant.'}
          </p>
          {!trein.perron && <Melding>NS heeft voor dit perron geen gegevens over trappen, liften en stopplek.</Melding>}
          <Loopadvies trein={trein} gekozen={rijtuig} zonderTrappen={zonderTrappen} />
          <p className={styles.uitleg}>
            Plekken zijn bij benadering. Rijdt de trein onderweg in omgekeerde richting verder, kies je rijtuig dan opnieuw.
          </p>
        </>
      )}
    </section>
  );
}
