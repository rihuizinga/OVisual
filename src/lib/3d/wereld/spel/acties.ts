import { zoekTikplek } from '@/lib/3d/wereld/plaats/tikplek';
import type { Plaats, Stand } from '@/lib/3d/wereld/typen';
import { BEGIN_M, OPSTIJG_M } from '@/lib/3d/wereld/zoom';
import { maakWandeling } from './wandeling';
import { opAfstand, type Bestemming, type Doel } from './bestemmingen';
import type { Wereldbouw } from './bouwWereld';
import type { Luisteraars } from './maakWereld';

/** Hoe hoog je boven het dak uitkomt als je binnen uitzoomt. */
const BOVEN_DAK_M = 34;
const GEEN_WEG = 'Daar weet ik geen veilige weg naartoe.';
const GEEN_WEG_ZONDER_TRAP = 'Daar weet ik geen weg zonder trappen naartoe.';
/** Tot hier draait je blik na het landen naar de ingang. */
const INGANG_M = 80;

export function kijkNaarIngang({ station, kijker }: Pick<Wereldbouw, 'station' | 'kijker'>, ik: Plaats) {
  const [ingang] = opAfstand(station.wereld.plekken.filter(({ soort }) => soort === 'ingang'), ik);
  if (!ingang || Math.hypot(ingang.x - ik.x, ingang.z - ik.z) > INGANG_M) return;
  kijker.kijkNaar(Math.atan2(ingang.x - ik.x, ik.z - ingang.z));
}

/** Wat je doet met een knop, een kneep of een tik. */
export function maakActies(bouw: Wereldbouw, { bijBericht, bijSprong }: Pick<Luisteraars, 'bijBericht' | 'bijSprong'>) {
  const { station, kijker, speler, toneel, ligging } = bouw;
  const { navigatie, ruimte, begin } = station;
  const wandeling = maakWandeling(speler, bijBericht, ({ kijkafstand }, { hoek }) => {
    speler.kijkNaar(hoek);
    if (!kijkafstand) return;
    kijker.zetZoom(Math.max(kijker.zoom(), kijkafstand));
    kijker.kijkNaar(hoek);
  });

  /** Loopt naar de eerste plek waar een veilige weg naartoe is. */
  function loop(plekken: readonly Stand[], doel: Doel | null, zonderTrappen = false) {
    if (speler.bezig() !== 'lopen') return;
    for (const plek of plekken) {
      const route = navigatie.route(speler.stand(), plek, { zonderTrappen });
      if (route) return wandeling.begin(route, { plek, doel, zonderTrappen });
    }
    bijBericht(zonderTrappen ? GEEN_WEG_ZONDER_TRAP : GEEN_WEG);
  }

  return {
    wandeling,
    loopNaar: (bestemming: Bestemming, zonderTrappen: boolean) =>
      loop(opAfstand(bestemming.plekken, speler.stand()), bestemming, zonderTrappen),
    /** Vanuit de lucht in één keer terug, om voor de ingang te landen. */
    async naarStation() {
      bijSprong();
      await ligging.naarStation();
      speler.verplaats({ ...begin, y: begin.y + BOVEN_DAK_M });
      kijker.zetZoom(BEGIN_M);
      kijker.las();
    },
    zoom(factor: number) {
      const nieuw = kijker.zoomMet(factor);
      const stand = speler.stand();
      const vliegt = speler.bezig() === 'vliegen';
      // Bij het landen blijf je jezelf zien; pas daarna kun je door je eigen ogen kijken.
      if (vliegt && nieuw < BEGIN_M) return kijker.zetZoom(BEGIN_M);
      if (vliegt || nieuw <= OPSTIJG_M || !station.binnen(stand)) return;
      // Onder een dak kun je niet opstijgen; dan sta je ineens erboven.
      bijSprong();
      speler.verplaats({ ...stand, y: BOVEN_DAK_M });
      kijker.zetZoom(OPSTIJG_M + BOVEN_DAK_M);
      kijker.las();
    },
    tik(x: number, y: number) {
      if (speler.bezig() !== 'lopen') return;
      const plek = zoekTikplek(toneel.camera.position, kijker.richting(x, y), navigatie, ruimte);
      if (plek) loop([{ ...plek, hoek: 0 }], null);
    },
  };
}

export type Acties = ReturnType<typeof maakActies>;
