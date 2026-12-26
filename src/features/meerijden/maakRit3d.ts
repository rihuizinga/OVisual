import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import type { PadPlek } from '@/lib/3d/spoor/spoorpad';
import { zonnestand } from '@/lib/tijd/zon';
import type { Stopmoment, TreinOpPerron, Weer } from '@/services/ov/types';
import type { Baan } from '@/lib/3d/rit/baan';
import { maakEigenTrein } from './eigenTrein';
import { maakLandschap } from '@/lib/3d/rit/landschap';
import { maakMeekijker, type Uitzicht } from './meekijken';
import { maakRitverloop, type Ritmelding } from '@/lib/3d/rit/ritverloop';
import { maakStations } from '@/lib/3d/rit/stations';

const MELD_ELKE_MS = 500;

export interface Rit {
  baan: Baan;
  stopmomenten: Stopmoment[];
  trein: TreinOpPerron | null;
}

/** Zet eerst de trein op zijn plek en houdt dan de camera erbij, buiten bij de neus of binnen op je stoel. */
function maakBeeldvoerder(
  kijker: ReturnType<typeof maakMeekijker>, eigen: ReturnType<typeof maakEigenTrein>,
  plekOp: (langs: number) => PadPlek, midden: () => number,
) {
  let uitzicht: Uitzicht = 'naast';
  const stoel = () => (uitzicht === 'raam' ? eigen.raamplek() : null);
  // In een bocht ligt je bak niet in het verlengde van de neus; op je stoel volgt de camera daarom die bak.
  const anker = () => {
    const plek = stoel();
    return (plek && eigen.plekIn(plek.langs)) ?? plekOp(midden() + eigen.lengte() / 2);
  };
  function kijk() {
    eigen.zetOp(plekOp, midden());
    kijker.zet(uitzicht, anker(), eigen.lengte(), stoel());
  }
  return {
    kijk,
    kijkNaar(nieuw: Uitzicht) {
      uitzicht = nieuw;
      kijk();
    },
    volg() {
      eigen.zetOp(plekOp, midden());
      kijker.volg(anker());
    },
  };
}

/** Bouwt de rit op en laat de trein rijden tot `opruimen`. */
export function maakRit3d(canvas: HTMLCanvasElement, { baan, stopmomenten, trein }: Rit, opMelding: (melding: Ritmelding) => void) {
  const stops = stopmomenten.map((stop, i) => ({ stop, naam: stop.halte, langs: baan.stops[i]!, tijd: Date.parse(stop.verwacht) }));
  const stil = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const verloop = maakRitverloop(stops, Date.now());
  let gestopt = false;
  let vorigeMelding = 0;
  let [vorigBeeld, bijBeeld] = [Date.now(), () => {}];

  const toneel = maakToneel(canvas, { bijBeeld: () => bijBeeld(), beweegt: () => false });
  const kijker = maakMeekijker(toneel);
  const stations = maakStations(baan, stops);
  const landschap = maakLandschap({
    toneel, baan, stations, begin: verloop.langs(), bijVerschuiving: kijker.verschuif,
  });
  const eigen = maakEigenTrein(toneel.scene);
  const beeldvoerder = maakBeeldvoerder(kijker, eigen, (langs) => landschap.plekOp(langs), verloop.langs);

  bijBeeld = () => {
    const nu = Date.now();
    verloop.stap(nu, eigen.klaarVoorVertrek);
    landschap.zorgVoor(verloop.langs());
    beeldvoerder.volg();
    const perron = verloop.aanPerron();
    eigen.bijPerron(perron < 0 ? undefined : stations.kant(perron));
    eigen.ververs(Math.min(1, (nu - vorigBeeld) / 1000), toneel.camera.position);
    vorigBeeld = nu;
    landschap.ververs();
    if (nu - vorigeMelding > MELD_ELKE_MS) {
      vorigeMelding = nu;
      const melding = verloop.melding(nu);
      eigen.toonHalte(melding.volgende?.naam);
      opMelding(melding);
    }
    if (!stil && !gestopt) toneel.vraagBeeld();
  };

  beeldvoerder.kijk();
  // Zonder tekening van NS rijd je mee zonder zichtbare trein.
  if (trein) eigen.laad(trein).then((gelukt) => gelukt && beeldvoerder.kijk(), () => {});
  const rustig = stil ? setInterval(toneel.vraagBeeld, 1000) : undefined;

  return {
    kijkNaar(nieuw: Uitzicht) {
      stations.toonKappen(nieuw !== 'boven');
      landschap.vervaag(nieuw === 'naast');
      beeldvoerder.kijkNaar(nieuw);
    },
    zetMeting: verloop.zetMeting,
    zetTijden: verloop.zetTijden,
    zetMoment(moment: number, weer: Weer | null) {
      const sfeer = bepaalSfeer(zonnestand(moment, landschap.midden()), weer);
      eigen.zetLampen(sfeer.lampen);
      toneel.zetHemel(sfeer);
      toneel.zetLicht(sfeer, false);
      landschap.zetLampen(sfeer.lampen);
    },
    opruimen() {
      gestopt = true;
      eigen.stop();
      clearInterval(rustig);
      landschap.opruimen();
      toneel.opruimen();
    },
  };
}
