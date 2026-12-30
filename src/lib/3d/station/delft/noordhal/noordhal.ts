import type { Punt } from '../../../spoor/spoorpad';
import type { Bordstuk } from '../../../borden/tekenWegwijzer';
import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { Oppervlak } from '../../basis/oppervlak';
import { doos, verf } from '../../basis/vormen';
import type { Schermen } from '../../bewegend/schermen';
import { hangNooduitgang, hangWegwijzer, zetReclame } from '../../onderdelen/bewegwijzering';
import { STAAL } from '../../onderdelen/verven';
import { NAAR_BUITEN, SCHUIN } from '../ingang/deuren';
import { DRAAIGATEN } from '../ingang/draaideur/maten';
import { hangLampen } from '../zuilen/lampen';
import { bouwZuilen } from '../zuilen/zuilen';
import { bouwKopwand } from './kopwand';
import { bouwNoordplafond, noordlampen, witlampen } from './plafond';
import { PLEISTER, WIT_Y } from '../halwand';
import { achterKantoor, EILAND, GLAS_V, NOORDHAL, NOORDHAL_Y, noordvloer, NOORDZUILEN } from './plan';
import { EILANDWAND, mozaiekkolom, plafondhoogte, WESTWAND, type Wanddeel } from './wandvorm';

/** Verder weg zie je door het glas alleen nog de mozaïekwanden. */
const ZICHT_M = 90;
/** Tot hier komt het mozaïek op de zuilen, ongeveer 60 procent. */
const ZUILMOZAIEK_M = 2.7;
/** Zo ver staan de banken van het glas. */
const BANK_M = 1;

/** Smalle metalen rand onderaan de wand, net ervoor. */
function plint({ punten }: Wanddeel) {
  const rand = new Oppervlak();
  rand.wand(punten.map(({ voet, uit }): Punt => [voet[0] + uit[0] * 0.03, voet[1] + uit[1] * 0.03]), 0.025, 0.125);
  return verf(rand.bouw(), STAAL);
}

/** Schuine, ronde wand van gebroken tegels: onderaan smaller dan bovenaan. */
function mozaiekwand(plaats: Bouwplaats, deel: Wanddeel) {
  const { punten, winkel } = deel;
  if (winkel) return;
  const vlak = plaats.vlak('accentwand');
  const kolommen = punten.map(mozaiekkolom);
  plaats.lak(plint(deel));
  let weg = 0;
  for (let i = 1; i < punten.length; i++) {
    const [a, b] = [punten[i - 1]!.voet, punten[i]!.voet];
    const [links, rechts, verder] = [kolommen[i - 1]!, kolommen[i]!, weg + Math.hypot(b[0] - a[0], b[1] - a[1])];
    for (let k = 1; k < links.length; k++) {
      const [y0, y1] = [links[k - 1]![1], links[k]![1]];
      const tint = k === 1 ? 0.78 : 1;
      vlak.vierhoek(
        [links[k - 1]!, rechts[k - 1]!, rechts[k]!, links[k]!], [[weg, y0], [verder, y0], [verder, y1], [weg, y1]], [tint, tint, 1, 1],
      );
    }
    weg = verder;
  }
}

/** Waar de latten boven de gang langs het glas ophouden bij de grote hal. */
function glasgang(plaats: Bouwplaats) {
  const breed = GLAS_V - EILAND.oost;
  const onder = WIT_Y - 0.04;
  plaats.lak(doos([breed, NOORDHAL_Y + 0.5 - onder, 0.12], [EILAND.oost + breed / 2, onder, NOORDHAL.zuid - 0.06], PLEISTER));
}

/** Banken langs het glas, met de rug naar buiten. */
function banken(plaats: Bouwplaats) {
  const [[v0, u0], [v1, u1]] = SCHUIN;
  const graden = (Math.atan2(-NAAR_BUITEN[0], NAAR_BUITEN[1]) * 180) / Math.PI;
  for (const deel of [0.56, 0.74]) {
    const [v, u] = [v0 + (v1 - v0) * deel - NAAR_BUITEN[0] * BANK_M, u0 + (u1 - u0) * deel - NAAR_BUITEN[1] * BANK_M];
    plaats.plaats('zilverbank', v, 0, u, graden);
    const plek = { v: v - NAAR_BUITEN[0] * 0.7, u: u - NAAR_BUITEN[1] * 0.7, y: 0, graden, vloer: 'gang-noord' };
    plaats.plek({ id: `bank-noord-${deel}`, soort: 'bank', ...plek });
  }
}

function borden(plaats: Bouwplaats, schermen: Schermen) {
  const hoog = { laag: 'boven', tot: NOORDHAL_Y } as const;
  const uit = [{ pijl: 'rechtdoor' }, { beeld: 'uitgang' }, { tekst: 'Uitgang', sub: 'Exit' }, { ruimte: true }] as const;
  const kantoor = [{ tekst: 'Stadskantoor' }] as const;
  const trein: Bordstuk[] = [
    { beeld: 'trein' }, { spoor: '1' }, { spoor: '2' }, { spoor: '3' }, { spoor: '4' }, { ruimte: true }, { pijl: 'rechtdoor' },
  ];
  hangWegwijzer(plaats, { ...hoog, v: -5, y: 2.9, u: -76, graden: 180 }, 3.2, [...uit], trein);
  hangWegwijzer(plaats, { ...hoog, v: -5.5, y: 2.9, u: -48, graden: 180 }, 4, [...uit, ...kantoor], trein);
  schermen.plafondschermen('boven', [-7.6, NOORDHAL_Y, -78.6], 12);
  plaats.plaats('plafondoog', -6.6, NOORDHAL_Y, -82.6, 0);
  hangNooduitgang(plaats, { laag: 'boven', v: -9.8, y: 3.3, u: -86.6, graden: 180 }, 'rechtdoor', 'rechtdoor');
  hangNooduitgang(plaats, { laag: 'boven', v: -4.4, y: 3.3, u: -66.6, graden: 180 }, 'rechts', 'links');
  plaats.plaats('brandkast', NOORDHAL.oost - 0.22, 0, -43.4, 270);
  [-87.5, -83].forEach((u, i) => zetReclame(plaats, { laag: 'boven', v: NOORDHAL.west + 0.7, y: 0, u, graden: 90 }, i + 2));
}

/** De lage hal achter de noordingang, met het glas over de hele lengte. Zie `plan.ts` voor wat bekend is en wat geschat. */
export function bouwNoordhal(plaats: Bouwplaats, schermen: Schermen) {
  plaats.laag = 'boven';
  const vloer = noordvloer();
  plaats.vlak('hal').vlak(vloer, 0.025);
  const gaten = DRAAIGATEN.filter((gat) => ligtIn(gat[18]!, vloer));
  plaats.vloer({ id: 'gang-noord', soort: 'hal', laag: 'steen', vlak: vloer, gaten, hoogte: () => 0 });
  for (const deel of [...EILANDWAND, ...WESTWAND]) mozaiekwand(plaats, deel);
  bouwKopwand(plaats);
  const [v, u] = NOORDZUILEN[1]!;
  plaats.apart(({ x, y, z }) => y > -6 && !achterKantoor(x, z) && Math.hypot(x - v, z - u) < ZICHT_M, () => {
    bouwNoordplafond(plaats);
    bouwZuilen(plaats, NOORDZUILEN, () => NOORDHAL_Y, { mozaiekhoog: ZUILMOZAIEK_M, warm: true });
  }, true);
  hangLampen(plaats, noordlampen(), () => NOORDHAL_Y, (plek) => ligtIn(plek, vloer));
  hangLampen(plaats, witlampen(), (v, u) => plafondhoogte([v, u]) - 0.06, (plek) => ligtIn(plek, vloer));
  glasgang(plaats);
  banken(plaats);
  borden(plaats, schermen);
}
