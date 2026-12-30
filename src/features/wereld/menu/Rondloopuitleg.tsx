import { Uitleg } from '@/components/Uitleg';
import { BRON } from '@/lib/bronnen';
import type { Weer } from '@/services/ov/types';
import { Bootuitleg } from './Bootuitleg';
import { Meldingkeuze } from './Meldingkeuze';
import { Rondleidinguitleg } from './Rondleidinguitleg';

interface Props {
  weer: Weer | null;
  /** Staan er hier echte verkeersborden? */
  borden: boolean;
  /** Begint hier een rondleiding? */
  rondleiding: boolean;
  /** Ligt hier een rondvaartboot? */
  rondvaart: boolean;
}

/** Hoe je rondloopt in de wereld, en waar alles vandaan komt. */
export function Rondloopuitleg({ weer, borden, rondleiding, rondvaart }: Props) {
  return (
    <Uitleg
      titel="Rondlopen"
      bronnen={[BRON.kadaster, BRON.luchtfoto, BRON.ns, BRON.weer, BRON.osm, BRON.borden, BRON.wegen, BRON.cbs, BRON.monumenten,
        BRON.hoogte, BRON.straatfotos, BRON.transitous]}
    >
      <p>Schuif met je duim onderin het beeld om te rennen. Je gaat meteen de kant op die je schuift, ook opzij.
        Naar beneden is omkeren. De camera draait vanzelf achter je.</p>
      <p>Sleep bovenin om een bocht te maken of omhoog en omlaag te kijken.</p>
      <p>Tik op de grond om erheen te lopen. Knijp om uit te zoomen: dan ga je vanzelf vliegen, en met je duim
        tot de buitenste ring nog harder. Zoom weer in om te landen.</p>
      <p>Bovenin kies je waar je heen wilt lopen. In het menu ernaast staan je personage, je tas, het geluid en de loopknoppen.
        Geluid hoor je ook als je telefoon op stil staat. Zet het in het menu uit als je dat niet wilt.</p>
      <p>Linksboven zit je telefoon. Daarop plan je je reis met trein, bus, tram en metro. De wereld wacht zolang op je.</p>
      <p>Op het ronde kaartje zie je waar je bent. Wat voor je ligt, ligt boven, en de N wijst naar het noorden. Tik erop
        om op de grote kaart een andere plek te kiezen. Wat leuk is om te doen, is daar geel.</p>
      <p>Met de knop eronder wissel je tussen lopen, je fiets, je auto en je bezem. Ze komen vanzelf naar je toe.</p>
      <p>Met de trein naar een andere stad kan binnenkort. Die steden zijn nog niet af.</p>
      {rondleiding && <Rondleidinguitleg />}
      {rondvaart && <Bootuitleg />}
      <p>Met een toetsenbord: pijltjes om te rennen, Q en E om te draaien,
        plus en min om te zoomen. Shift is harder vliegen.</p>
      <p>{weer ? `Het is nu ${weer.temperatuur}° en ${weer.omschrijving}; dat zie je ook buiten.` : 'Het weer is nu niet bekend.'}</p>
      <p>Sporen, perrons en gebouwen komen van echte kaarten. De inrichting is nagemaakt.</p>
      {borden && <p>De verkeersborden staan op hun echte plek. Sommige zijn al een paar jaar niet nagekeken.
        Ook stoplichten, brievenbussen en containers staan waar ze horen. Wanneer een licht op groen springt, is verzonnen.</p>}
      <p>Auto's staan in echte parkeervakken. De auto's zelf en hun kentekens zijn verzonnen. Hoeveel er rijden is een
        schatting voor dit uur van de dag. Stap in met de knop: veeg omhoog voor gas en omlaag om te remmen.</p>
      <p>Tijden van bus en tram: minuten als de vervoerder ze volgt, anders de tijd uit de
        dienstregeling. <a href="https://transitous.org/sources/">Met dank aan Transitous</a>. De abri's zijn nagemaakt.</p>
      <p>In de fietsenstalling kun je een fiets huren, als het station die echt heeft. Op de stoep loop je met de fiets, op
        de weg kun je opstappen. Duim omhoog is trappen, omlaag is remmen.</p>
      <p>Inchecken, uitchecken en een fiets huren zijn hier een spel: er wordt niets afgeschreven.</p>
      <p>In de winkels koop je met speelgeld. De prijzen zijn bedacht, ook bij winkels met een echte naam.</p>
      <p>De huurscooters in Delft zijn nagemaakt. Waar je er in de binnenstad een mag parkeren, komt van de gemeente. Hoeveel er
        staan en hoe ze eruitzien, is geschat.</p>
      <Meldingkeuze />
    </Uitleg>
  );
}
