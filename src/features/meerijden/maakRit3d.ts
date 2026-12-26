import { bepaalSfeer } from '@/lib/3d/omgeving/sfeer';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { zonnestand } from '@/lib/zon';
import type { Stopmoment, TreinOpPerron, Weer } from '@/services/ov/types';
import type { Baan } from './baan';
import { maakEigenTrein } from './eigenTrein';
import { maakLandschap } from './landschap';
import { maakMeekijker, type Uitzicht } from './meekijken';
import { maakRitverloop, type Ritmelding } from './ritverloop';
import { maakStations } from './stations';

const MELD_ELKE_MS = 500;

export interface Rit {
  baan: Baan;
  stopmomenten: Stopmoment[];
  trein: TreinOpPerron | null;
}

/** Bouwt de rit op en laat de trein rijden tot `opruimen`. */
export function maakRit3d(canvas: HTMLCanvasElement, { baan, stopmomenten, trein }: Rit, opMelding: (melding: Ritmelding) => void) {
  const stops = stopmomenten.map((stop, i) => ({ stop, naam: stop.halte, langs: baan.stops[i]!, tijd: Date.parse(stop.verwacht) }));
  const stil = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const verloop = maakRitverloop(stops, Date.now());
  let uitzicht: Uitzicht = 'naast';
  let gestopt = false;
  let vorigeMelding = 0;
  let bijBeeld = () => {};

  const toneel = maakToneel(canvas, { bijBeeld: () => bijBeeld(), beweegt: () => false });
  const kijker = maakMeekijker(toneel);
  const stations = maakStations(stops);
  const landschap = maakLandschap({
    toneel, baan, stations, begin: verloop.langs(), bijVerschuiving: kijker.verschuif,
  });
  const eigen = maakEigenTrein(toneel.scene);
  const neus = () => landschap.plekOp(verloop.langs() + eigen.lengte() / 2);
  const kijk = () => kijker.zet(uitzicht, neus(), eigen.lengte());

  bijBeeld = () => {
    const nu = Date.now();
    verloop.stap(nu);
    landschap.zorgVoor(verloop.langs());
    eigen.zetOp(landschap.plekOp, verloop.langs());
    kijker.volg(neus());
    landschap.ververs();
    if (nu - vorigeMelding > MELD_ELKE_MS) {
      vorigeMelding = nu;
      opMelding(verloop.melding(nu));
    }
    if (!stil && !gestopt) toneel.vraagBeeld();
  };

  kijk();
  // Zonder tekening van NS rijd je mee zonder zichtbare trein.
  if (trein) eigen.laad(trein).then((gelukt) => gelukt && kijk(), () => {});
  const rustig = stil ? setInterval(toneel.vraagBeeld, 1000) : undefined;

  return {
    kijkNaar(nieuw: Uitzicht) {
      uitzicht = nieuw;
      stations.toonKappen(nieuw !== 'boven');
      kijk();
    },
    zetMeting: verloop.zetMeting,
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
