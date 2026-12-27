import { Uitleg } from '@/components/Uitleg';
import { BRON } from '@/lib/bronnen';
import type { Weer } from '@/services/ov/types';

/** Achter het vraagteken: hoe je rondloopt, waar alles vandaan komt en wat is nagemaakt. */
export function Werelduitleg({ weer }: { weer: Weer | null }) {
  return (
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
}
