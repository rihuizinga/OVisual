import { useCallback, useState } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import { BRON } from '@/lib/bronnen';
import { useOphalen } from '@/lib/useOphalen';
import { omgevingService } from '@/services/omgeving/omgevingService';
import { ovService } from '@/services/ov/ovService';
import { useWeer } from '@/services/ov/useWeer';
import { laatDoorlopen } from './beeld/laatDoorlopen';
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
  const weer = useWeer(id);
  const [ingecheckt, setIngecheckt] = useState(false);
  const [rit, setRit] = useState<Meerit | null>(null);

  const uitleg = (
    <Uitleg titel="Rondlopen" bronnen={[BRON.kadaster, BRON.luchtfoto, BRON.ns, BRON.weer, BRON.osm, BRON.transitous]}>
      <p>Schuif met je duim onderin het beeld om te rennen. Schuif je opzij, dan maak je een bocht; naar beneden
        is omkeren.</p>
      <p>Sleep bovenin om je om te draaien of omhoog en omlaag te kijken. De camera blijft altijd achter je.</p>
      <p>Tik op de grond om erheen te lopen. Knijp om uit te zoomen: dan ga je vanzelf vliegen, en met je duim
        tot de buitenste ring nog harder. Zoom weer in om te landen.</p>
      <p>Bovenin kies je waar je heen wilt lopen. In het menu ernaast staan je personage, je tas, het geluid en de loopknoppen.</p>
      <p>Met een toetsenbord: pijltjes om te rennen, Q en E om te draaien,
        plus en min om te zoomen. Shift is harder vliegen.</p>
      <p>{weer ? `Het is nu ${weer.temperatuur}° en ${weer.omschrijving}; dat zie je ook buiten.` : 'Het weer is nu niet bekend.'}</p>
      <p>Sporen, perrons en gebouwen komen van echte kaarten. De inrichting is nagemaakt.</p>
      <p>Tijden van bus en tram: minuten als de vervoerder ze volgt, anders de tijd uit de
        dienstregeling. <a href="https://transitous.org/sources/">Met dank aan Transitous</a>. De abri's zijn nagemaakt.</p>
      <p>In de fietsenstalling kun je een fiets huren, als het station die echt heeft. Op de stoep loop je met de fiets, op
        de weg kun je opstappen. Duim omhoog is trappen, omlaag is remmen.</p>
      <p>Inchecken, uitchecken en een fiets huren zijn hier een spel: er wordt niets afgeschreven.</p>
      <p>In de winkels koop je met speelgeld. De prijzen zijn bedacht, ook bij winkels met een echte naam.</p>
      <p>
        De huurscooters in Delft zijn nagemaakt. Waar je er in de binnenstad een mag parkeren, komt van de gemeente. Hoeveel er staan en
        hoe ze eruitzien, is geschat.
      </p>
    </Uitleg>
  );

  return (
    <section ref={laatDoorlopen} className={styles.wereld} data-kader="">
      {data && (
        <WereldBeeld
          gegevens={data}
          {...{ kaart, spullen, weer, vertrekken, haltevertrekken, personage, onVliegen, briefje }}
          onIncheck={setIngecheckt}
          onRit={setRit}
          onStation={setHier}
        />
      )}
      <div className={styles.kop}>
        <Schermkop titel={rit ? treinsoort(rit.trein) : naam} onTerug={onTerug} uitleg={uitleg}>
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
