import { zoekTikplek } from '@/lib/3d/wereld/plaats/tikplek';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { BEGIN_M, OPSTIJG_M } from '@/lib/3d/wereld/zoom';
import { opAfstand } from './bestemmingen';
import type { Luisteraars, Wereldbouw } from './maakWereld';

/** Hoe hoog je boven het dak uitkomt als je binnen uitzoomt. */
const BOVEN_DAK_M = 34;
const GEEN_WEG = 'Daar weet ik geen veilige weg naartoe.';
/** Tot hier draait je blik na het landen naar de ingang. */
const INGANG_M = 80;

export function kijkNaarIngang({ station, kijker }: Pick<Wereldbouw, 'station' | 'kijker'>, ik: Plaats) {
  const [ingang] = opAfstand(station.wereld.plekken.filter(({ soort }) => soort === 'ingang'), ik);
  if (!ingang || Math.hypot(ingang.x - ik.x, ingang.z - ik.z) > INGANG_M) return;
  kijker.kijkNaar(Math.atan2(ingang.x - ik.x, ik.z - ingang.z));
}

/** Wat je doet met een knop, een kneep of een tik. */
export function maakActies({ station, kijker, speler, toneel }: Wereldbouw, luister: Pick<Luisteraars, 'bijBericht' | 'bijSprong'>) {
  const { navigatie, ruimte } = station;

  /** Loopt naar de eerste plek waar een veilige weg naartoe is. */
  function loopNaar(plekken: readonly Plaats[]): boolean {
    if (speler.bezig() !== 'lopen') return false;
    for (const plek of plekken) {
      const route = navigatie.route(speler.stand(), plek);
      if (!route) continue;
      speler.volg(route);
      return true;
    }
    luister.bijBericht(GEEN_WEG);
    return false;
  }

  return {
    loopNaar,
    zoom(factor: number) {
      const nieuw = kijker.zoomMet(factor);
      const stand = speler.stand();
      const vliegt = speler.bezig() === 'vliegen';
      // Bij het landen blijf je jezelf zien; pas daarna kun je door je eigen ogen kijken.
      if (vliegt && nieuw < BEGIN_M) return kijker.zetZoom(BEGIN_M);
      if (vliegt || nieuw <= OPSTIJG_M || !station.binnen(stand)) return;
      // Onder een dak kun je niet opstijgen; dan sta je ineens erboven.
      luister.bijSprong();
      speler.verplaats({ ...stand, y: BOVEN_DAK_M });
      kijker.zetZoom(OPSTIJG_M + BOVEN_DAK_M);
      kijker.las();
    },
    tik(x: number, y: number) {
      if (speler.bezig() !== 'lopen') return;
      const plek = zoekTikplek(toneel.camera.position, kijker.richting(x, y), navigatie, ruimte);
      if (plek) loopNaar([plek]);
    },
  };
}
