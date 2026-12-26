import { useCallback } from 'react';
import { Laden } from '@/components/Laden';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import { BRON } from '@/lib/bronnen';
import { useOphalen } from '@/lib/useOphalen';
import { omgevingService } from '@/services/omgeving/omgevingService';
import { ovService } from '@/services/ov/ovService';
import { useWeer } from '@/services/ov/useWeer';
import styles from './Wereld.module.css';
import type { Personagevenster } from './Omkleden';
import { WereldBeeld } from './WereldBeeld';

interface Props {
  station: { id: string; naam: string };
  onTerug: () => void;
  /** Overal in het land een plaats zoeken en erheen vliegen. */
  onVliegen: () => void;
  /** Venster om je personage samen te stellen; dat hoort bij een andere functie. */
  personage: Personagevenster;
}

const VERVERS_MS = 30_000;

async function haalStation({ id, naam }: Props['station'], signal: AbortSignal): Promise<Stationsgegevens | null> {
  const [plattegrond, voorzieningen] = await Promise.all([
    ovService.plattegrond(id, signal),
    // Zonder winkels kun je nog steeds rondlopen.
    ovService.voorzieningen(id, signal).catch(() => []),
  ]);
  return plattegrond && { code: id, naam, plattegrond, voorzieningen };
}

/** De wereld van OVisual, over het hele scherm. */
export function WereldScherm({ station, onTerug, onVliegen, personage }: Props) {
  const { id, naam } = station;
  const { data, fout, bezig, vernieuw } = useOphalen(useCallback((signal: AbortSignal) => haalStation({ id, naam }, signal), [id, naam]));
  const { data: vertrekken } = useOphalen(useCallback((signal: AbortSignal) => ovService.vertrekken(id, signal), [id]), VERVERS_MS);
  // Komt de kaart van de straat niet, dan loop je over de smalle paden die er al zijn.
  const { data: kaart } = useOphalen(useCallback((signal: AbortSignal) => ovService.grond(id, signal), [id]));
  const { data: spullen } = useOphalen(useCallback((signal: AbortSignal) => omgevingService.buitenspullen(id, signal), [id]));
  const weer = useWeer(id);

  const uitleg = (
    <Uitleg titel="Rondlopen" bronnen={[BRON.kadaster, BRON.luchtfoto, BRON.ns, BRON.weer, BRON.osm]}>
      <p>Schuif met je duim onderin het beeld om te lopen. Schuif je tot de buitenste ring, dan ren je. Met de renknop blijf je
        rennen, ook als je ergens naartoe gaat.</p>
      <p>Sleep bovenin om rond te kijken. Loop je verder, dan komt de camera vanzelf weer achter je; met de cameraknop meteen.</p>
      <p>Tik op de grond om erheen te lopen. Knijp om uit te zoomen: dan ga je vanzelf vliegen. Zoom weer in om te landen.</p>
      <p>Met een toetsenbord: pijltjes om te lopen, met Shift erbij rennen,
        Q en E om te draaien, C voor de camera achter je, plus en min om te zoomen.</p>
      <p>{weer ? `Het is nu ${weer.temperatuur}° en ${weer.omschrijving}; dat zie je ook buiten.` : 'Het weer is nu niet bekend.'}</p>
      <p>Sporen, perrons en gebouwen komen van echte kaarten. De inrichting is nagemaakt.</p>
    </Uitleg>
  );

  return (
    <section className={styles.wereld}>
      {data && <WereldBeeld gegevens={data} {...{ kaart, spullen, weer, vertrekken, personage, onVliegen }} />}
      <div className={styles.kop}><Schermkop titel={naam} onTerug={onTerug} uitleg={uitleg} /></div>
      <div className={styles.midden}>
        {bezig && !data && <Laden wat={`Kaart van station ${naam} ophalen`} />}
        {fout && !data && <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: vernieuw }}>Het station laden lukt nu niet.</Melding>}
        {!bezig && !fout && !data && <Melding>Van dit station is nog geen kaart om in rond te lopen.</Melding>}
      </div>
    </section>
  );
}
