import { useCallback, useState } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { useOphalen } from '@/lib/useOphalen';
import { omgevingService } from '@/services/omgeving/omgevingService';
import { ovService } from '@/services/ov/ovService';
import { useWeer } from '@/services/ov/useWeer';
import { laatDoorlopen } from './beeld/laatDoorlopen';
import { Rondloopuitleg } from './menu/Rondloopuitleg';
import { useHaltevertrekken } from './ophalen/useHaltevertrekken';
import { useStraat } from './ophalen/useStraat';
import { haalStation } from './ophalen/wereldbron';
import styles from './Wereld.module.css';
import type { Personagevenster } from './Omkleden';
import { Inchecktteken } from './Incheckstand';
import { Volgendehalte, treinsoort, type Meerit } from './Ritstand';
import type { Wereldinvoer } from './useWereld';
import { WereldBeeld } from './WereldBeeld';

interface Props {
  station: { id: string; naam: string };
  onTerug: () => void;
  /** Overal in het land een plaats zoeken en erheen vliegen. */
  onVliegen: () => void;
  /** Venster om je personage samen te stellen; dat hoort bij een andere functie. */
  personage: Personagevenster;
  /** Hier staat waar je was, als je van een ander scherm terugkomt. */
  briefje: Wereldinvoer['briefje'];
}

const VERVERS_MS = 30_000;

/** De wereld van OVisual, over het hele scherm. */
export function WereldScherm({ station, onTerug, onVliegen, personage, briefje }: Props) {
  const { id: begin, naam: beginnaam } = station;
  const { data, fout, bezig, vernieuw } = useOphalen(
    useCallback((signal: AbortSignal) => haalStation(begin, beginnaam, signal), [begin, beginnaam]),
  );
  /** Waar je nu bent: na een treinreis is dat een ander station dan waar je begon. */
  const [{ code: id, naam }, setHier] = useState({ code: begin, naam: beginnaam });
  const { data: vertrekken } = useOphalen(useCallback((signal: AbortSignal) => ovService.vertrekken(id, signal), [id]), VERVERS_MS);
  const haltevertrekken = useHaltevertrekken(id);
  const kaart = useStraat(id);
  const { data: spullen } = useOphalen(useCallback((signal: AbortSignal) => omgevingService.buitenspullen(id, signal), [id]));
  const { data: straatbeeld } = useOphalen(useCallback((signal: AbortSignal) => omgevingService.straatbeeld(id, signal), [id]));
  const weer = useWeer(id);
  const [ingecheckt, setIngecheckt] = useState(false);
  const [rit, setRit] = useState<Meerit | null>(null);

  return (
    <section ref={laatDoorlopen} className={styles.wereld} data-kader="">
      {data && (
        <WereldBeeld
          gegevens={data}
          {...{ kaart, spullen, straatbeeld, weer, vertrekken, haltevertrekken, personage, onVliegen, briefje }}
          onIncheck={setIngecheckt}
          onRit={setRit}
          onStation={setHier}
        />
      )}
      <div className={styles.kop}>
        <Schermkop
          titel={rit ? treinsoort(rit.trein) : naam}
          onTerug={onTerug}
          uitleg={<Rondloopuitleg weer={weer} borden={Boolean(straatbeeld)} />}
        >
          {rit ? <Volgendehalte rit={rit} /> : <Inchecktteken ingecheckt={ingecheckt} />}
        </Schermkop>
      </div>
      <div className={styles.midden}>
        {bezig && !data && <Laden wat={`Kaart van station ${naam} ophalen`} />}
        {fout && !data && <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>Het station laden lukt nu niet.</Melding>}
        {!bezig && !fout && !data && <Melding>Van dit station is nog geen kaart om in rond te lopen.</Melding>}
      </div>
    </section>
  );
}
