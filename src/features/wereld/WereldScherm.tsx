import { useCallback, useState } from 'react';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { rondleidingBij } from '@/lib/rondleiding';
import { useOphalen } from '@/lib/useOphalen';
import { omgevingService } from '@/services/omgeving/omgevingService';
import type { Coordinaat } from '@/services/ov/types';
import { ovService } from '@/services/ov/ovService';
import { useWeer } from '@/services/ov/useWeer';
import { laaddoel } from './beeld/laaddoel';
import { BEGINBEELD, Laadscherm } from './beeld/Laadscherm';
import { laatDoorlopen } from './beeld/laatDoorlopen';
import { heeftRondvaart } from '@/lib/3d/boot/vaart/waar';
import { Rondloopuitleg } from './menu/Rondloopuitleg';
import { useHaltevertrekken } from './ophalen/useHaltevertrekken';
import { useStraat } from './ophalen/useStraat';
import { haalStation } from './ophalen/wereldbron';
import styles from './Wereld.module.css';
import type { Personagevenster } from './Omkleden';
import { Inchecktteken } from './Incheckstand';
import { Volgendehalte, treinsoort, type Meerit } from './Ritstand';
import type { Wereldinvoer } from './useWereld';
import { zoekStartplek } from '@/lib/3d/wereld/waar/startplekken';
import { WereldBeeld } from './WereldBeeld';

interface Props {
  station: { id: string; naam: string };
  /** Je pakt je telefoon, met de reisplanner. */
  onTelefoon: () => void;
  opTelefoon: boolean;
  kaartOpen?: boolean;
  /** Open de kaart van de stad, met waar je nu staat. */
  onVliegen: (hier: { plek: Coordinaat; hoek: number }) => void;
  /** Venster om je personage samen te stellen; dat hoort bij een andere functie. */
  personage: Personagevenster;
  /** Hier staat waar je was, als je van een ander scherm terugkomt. */
  briefje: Wereldinvoer['briefje'];
  /** De plek die je op de kaart koos, in plaats van bij het station. */
  begin?: Wereldinvoer['begin'];
}

const VERVERS_MS = 30_000;

/** De wereld van OVisual, over het hele scherm. */
export function WereldScherm({ station, onTelefoon, opTelefoon, kaartOpen = false, onVliegen, personage, briefje, begin = null }: Props) {
  const { id: code, naam: beginnaam } = station;
  const { data, fout, bezig, vernieuw } = useOphalen(
    useCallback((signal: AbortSignal) => haalStation(code, beginnaam, signal), [code, beginnaam]),
  );
  /** Waar je nu bent: na een treinreis is dat een ander station dan waar je begon. */
  const [{ code: id, naam }, setHier] = useState({ code, naam: beginnaam });
  const { data: vertrekken } = useOphalen(useCallback((signal: AbortSignal) => ovService.vertrekken(id, signal), [id]), VERVERS_MS);
  const haltevertrekken = useHaltevertrekken(id);
  const kaart = useStraat(id);
  const { data: spullen } = useOphalen(useCallback((signal: AbortSignal) => omgevingService.buitenspullen(id, signal), [id]));
  const { data: straatbeeld } = useOphalen(useCallback((signal: AbortSignal) => omgevingService.straatbeeld(id, signal), [id]));
  const weer = useWeer(id);
  const [laden, setLaden] = useState(BEGINBEELD);
  const [terugDoel] = useState(() => laaddoel(briefje));
  const doel = laden.stand === 'terug' ? null : terugDoel;
  const plek = (laden.stand !== 'terug' && zoekStartplek(begin?.id)) || zoekStartplek(id);
  const [kaartvak, setKaartvak] = useState<HTMLElement | null>(null);
  const mis = !data && !bezig;
  const laadt = !mis && laden.stand !== 'open' && laden.stand !== 'dicht';
  const [ingecheckt, setIngecheckt] = useState(false);
  const [rit, setRit] = useState<Meerit | null>(null);

  return (
    <section ref={laatDoorlopen} className={styles.wereld} data-kader="">
      {data && (
        <WereldBeeld
          gegevens={data}
          {...{ kaart, spullen, straatbeeld, weer, vertrekken, haltevertrekken, personage, onVliegen, briefje, begin, kaartvak }}
          opTelefoon={opTelefoon}
          kaartOpen={kaartOpen}
          onIncheck={setIngecheckt}
          onRit={setRit}
          onStation={setHier}
          onLaden={setLaden}
        />
      )}
      {!mis && <Laadscherm naam={doel?.naam ?? plek?.naam ?? naam} plek={doel ?? plek} kop={doel?.kop} beeld={data ? laden : BEGINBEELD} />}
      <div className={styles.kop} data-laadt={laadt || undefined}>
        <Schermkop
          titel={rit ? treinsoort(rit.trein) : naam}
          onTelefoon={onTelefoon}
          uitleg={(
            <Rondloopuitleg
              weer={weer} borden={Boolean(straatbeeld)} rondleiding={rondleidingBij(id) !== null} rondvaart={heeftRondvaart(id)}
            />
          )}
        >
          {rit ? <Volgendehalte rit={rit} /> : <Inchecktteken ingecheckt={ingecheckt} />}
        </Schermkop>
        <div ref={setKaartvak} className={styles.kaartvak} />
      </div>
      <div className={styles.midden}>
        {fout && !data && <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>Het station laden lukt nu niet.</Melding>}
        {!bezig && !fout && !data && <Melding>Van dit station is nog geen kaart om in rond te lopen.</Melding>}
      </div>
    </section>
  );
}
