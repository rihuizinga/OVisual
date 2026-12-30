import type { Punt } from '../../../spoor/spoorpad';
import type { Bordstuk } from '../../../borden/tekenWegwijzer';
import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { alleen, doos } from '../../basis/vormen';
import type { Schermen } from '../../bewegend/schermen';
import { hangNooduitgang, hangWegwijzer, zetReclame } from '../../onderdelen/bewegwijzering';
import { licht, STAAL } from '../../onderdelen/verven';
import { bijGevel, NAAR_BUITEN, ZIJGANGEN } from '../ingang/deuren';
import { DRAAIGATEN } from '../ingang/draaideur/maten';
import { hangLampen } from '../zuilen/lampen';
import { bouwZuilen } from '../zuilen/zuilen';
import { bouwKopwand } from './kopwand';
import { bouwNoordplafond, noordlampen } from './plafond';
import { PLEISTER, WIT_Y } from '../halwand';
import { EILAND, GLAS_V, GLASGANG, leun, NOORDHAL, NOORDHAL_Y, noordvloer, NOORDZUILEN, WAND_HOOG, WANDEN, ZIJ_HOOG } from './plan';

/** Hoe ver de wand op elke hoogte nog naar voren staat: onderin het schuinst, boven recht. */
const LEUNING = [[0, 1], [0.9, 0.55], [2.1, 0.18], [WAND_HOOG, 0]] as const;
/** Tot hier komt het mozaïek op de zuilen, ongeveer 60 procent. */
const ZUILMOZAIEK_M = 2.7;

/** Smalle metalen rand onderaan de wand. */
function plint(a: Punt, b: Punt) {
  const graden = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
  const plek = [(a[0] + b[0]) / 2, 0.075, (a[1] + b[1]) / 2] as const;
  return doos([0.05, 0.1, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.02], plek, STAAL, { draai: [0, graden, 0] });
}

/** Schuine, ronde wand van gebroken tegels. */
function mozaiekwand(plaats: Bouwplaats, lijn: readonly Punt[]) {
  const vlak = plaats.vlak('accentwand');
  for (let k = 1; k < LEUNING.length; k++) {
    const [[y0, d0], [y1, d1]] = [LEUNING[k - 1]!, LEUNING[k]!];
    const [onder, boven] = [leun(lijn, d0), leun(lijn, d1)];
    if (k === 1) for (let i = 1; i < lijn.length; i++) plaats.lak(plint(onder[i - 1]!, onder[i]!));
    let weg = 0;
    for (let i = 1; i < lijn.length; i++) {
      const [a, b, c, d] = [onder[i - 1]!, onder[i]!, boven[i]!, boven[i - 1]!];
      const verder = weg + Math.hypot(lijn[i]![0] - lijn[i - 1]![0], lijn[i]![1] - lijn[i - 1]![1]);
      const tint = y0 === 0 ? 0.78 : 1;
      vlak.vierhoek(
        [[a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]]],
        [[weg, y0], [verder, y0], [verder, y1], [weg, y1]], [tint, tint, 1, 1],
      );
      weg = verder;
    }
  }
}

function zijganglampen(plaats: Bouwplaats) {
  for (const begin of ZIJGANGEN) {
    const [v, u] = bijGevel(begin);
    const graden = (Math.atan2(NAAR_BUITEN[0], NAAR_BUITEN[1]) * 180) / Math.PI;
    for (const m of [2.8, 7]) {
      const plek = [v - NAAR_BUITEN[0] * m, ZIJ_HOOG - 0.03, u - NAAR_BUITEN[1] * m] as const;
      plaats.lak(alleen(doos([0.14, 0.05, 3], plek, licht('#fff1da', 1), { draai: [0, graden, 0] }), 'onder', 'links', 'rechts'));
    }
  }
}

/** De gang langs het glas: lampen in de lengte, en een smalle rand waar het lage plafond bij de grote hal begint. */
function glasgang(plaats: Bouwplaats) {
  const [[v0, u0], [v1, u1]] = GLASGANG;
  const breed = GLAS_V - EILAND.oost;
  plaats.lak(doos([breed, WIT_Y - ZIJ_HOOG + 0.04, 0.12], [EILAND.oost + breed / 2, ZIJ_HOOG - 0.02, NOORDHAL.zuid - 0.06], PLEISTER));
  const graden = (Math.atan2(v1 - v0, u1 - u0) * 180) / Math.PI;
  for (const deel of [-0.2, 0.15, 0.5, 0.85]) {
    const plek = [v0 + (v1 - v0) * deel - 1.6, ZIJ_HOOG - 0.03, u0 + (u1 - u0) * deel] as const;
    plaats.lak(alleen(doos([0.14, 0.05, 3], plek, licht('#fff1da', 1), { draai: [0, graden, 0] }), 'onder', 'links', 'rechts'));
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
  plaats.plaats('brandkast', NOORDHAL.oost - 0.42, 0, -72.2, 270);
  [-87.5, -83].forEach((u, i) => zetReclame(plaats, { laag: 'boven', v: NOORDHAL.west + 0.7, y: 0, u, graden: 90 }, i + 2));
}

/** De lage hal achter de noordingang, met twee zijgangen naar de schuine gevel. Zie `plan.ts` voor wat bekend is en wat geschat. */
export function bouwNoordhal(plaats: Bouwplaats, schermen: Schermen) {
  plaats.laag = 'boven';
  const vloer = noordvloer();
  plaats.vlak('hal').vlak(vloer, 0.025);
  const gaten = DRAAIGATEN.filter((gat) => ligtIn(gat[18]!, vloer));
  plaats.vloer({ id: 'gang-noord', soort: 'hal', laag: 'steen', vlak: vloer, gaten, hoogte: () => 0 });
  for (const wand of Object.values(WANDEN)) mozaiekwand(plaats, wand);
  for (const id of ['noord', 'zij-1', 'zij-2'] as const) bouwKopwand(plaats, id);
  bouwNoordplafond(plaats);
  bouwZuilen(plaats, NOORDZUILEN, () => NOORDHAL_Y, { mozaiekhoog: ZUILMOZAIEK_M });
  hangLampen(plaats, noordlampen(), () => NOORDHAL_Y, (plek) => ligtIn(plek, vloer));
  zijganglampen(plaats);
  glasgang(plaats);
  borden(plaats, schermen);
}
