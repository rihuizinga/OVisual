import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos, platVlak, stang, type Verf, verf, type Vorm } from '../../basis/vormen';
import { licht, STAAL } from '../../onderdelen/verven';
import { schuif } from '../noordhal/bocht';
import {
  BAANBEGIN, BALIELIJN, KANTOOR_DIEP, KOPWAND, MOZAIEK_HOOG, naastBaan, NOORDWAND, OPENING, plafondhoogte, ZUIDWAND,
} from './plan';

const WIT: Verf = { kleur: '#fbfaf7', ruw: 0.7 };
const WARM: Verf = { kleur: '#efe2cb', ruw: 0.8 };
/** Boven het mozaïek springt de witte wand iets terug. */
const TERUG_M = 0.14;
/** Zo ver steekt de onderrand van het mozaïek boven de balies uit. */
const WELVING_M = 0.24;
/** Straal van de ronde overgang tussen wand en plafond. */
const OVERGANG_M = 0.8;

const afstanden = (lijn: readonly Punt[]) => {
  let weg = 0;
  return lijn.map(([v, u], i) => (weg += i ? Math.hypot(v - lijn[i - 1]![0], u - lijn[i - 1]![1]) : 0));
};

/** Rechtopstaand stuk wand tussen twee punten, met op elk punt een eigen onder- en bovenkant. */
function vlakwand(plaats: Bouwplaats, [a, b]: readonly [Punt, Punt], [wa, wb]: readonly [number, number], hoog: readonly number[]) {
  const [oa, ob, bb, ba] = hoog as [number, number, number, number];
  plaats.vlak('accentwand').vierhoek(
    [[a[0], oa, a[1]], [b[0], ob, b[1]], [b[0], bb, b[1]], [a[0], ba, a[1]]],
    [[wa, oa], [wb, ob], [wb, bb], [wa, ba]],
    [oa < 0.2 ? 0.8 : 1, ob < 0.2 ? 0.8 : 1, 1, 1],
  );
}

/** Tot hoe hoog en vanaf waar er mozaïek zit op deze plek langs de baan: de opening is aan de zijkanten schuin afgesneden. */
export function openingBij(weg: number): readonly [number, number] {
  const { van, tot, onder, boven, schuin } = OPENING;
  const deel = Math.min((weg - van) / schuin, (tot - weg) / schuin);
  if (deel <= 0) return [onder, onder];
  return [onder, onder + (boven - onder) * Math.min(1, deel)];
}

/** Boven de balies welft het mozaïek naar voren; onder de rand loopt een warme lichtlijn. */
function legWelving(plaats: Bouwplaats, [a, b]: readonly [Punt, Punt], [wa, wb]: readonly [number, number], [ya, yb]: [number, number]) {
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const naar: Punt = [(b[1] - a[1]) / lang, (a[0] - b[0]) / lang];
  const punt = ([v, u]: Punt, onder: number, t: number) => {
    const bol = WELVING_M * (1 - t) ** 2 * Math.max(0, (onder - OPENING.onder) / (OPENING.boven - OPENING.onder));
    return [v + naar[0] * bol, onder + (MOZAIEK_HOOG - onder) * t, u + naar[1] * bol] as const;
  };
  const vlak = plaats.vlak('accentwand');
  for (let i = 0; i < 4; i++) {
    const hoeken = [punt(a, ya, i / 4), punt(b, yb, i / 4), punt(b, yb, (i + 1) / 4), punt(a, ya, (i + 1) / 4)] as const;
    vlak.vierhoek(hoeken, [[wa, hoeken[0][1]], [wb, hoeken[1][1]], [wb, hoeken[2][1]], [wa, hoeken[3][1]]]);
  }
  const [p, q] = [punt(a, ya, 0), punt(b, yb, 0)];
  plaats.lak(stang([p[0], p[1] - 0.012, p[2]], [q[0], q[1] - 0.012, q[2]], 0.02, licht('#ffd39a', 1), 5));
}

function legMozaiek(plaats: Bouwplaats, lijn: readonly Punt[], opening: (weg: number) => readonly [number, number] | null = () => null) {
  const wegen = afstanden(lijn);
  for (let i = 1; i < lijn.length; i++) {
    const [stuk, w] = [[lijn[i - 1]!, lijn[i]!] as const, [wegen[i - 1]!, wegen[i]!] as const];
    const [a, b] = [opening(w[0]), opening(w[1])];
    if (!a || !b) vlakwand(plaats, stuk, w, [0, 0, MOZAIEK_HOOG, MOZAIEK_HOOG]);
    else {
      vlakwand(plaats, stuk, w, [0, 0, b[0], a[0]]);
      legWelving(plaats, stuk, w, [a[1], b[1]]);
    }
  }
}

/** Ronde overgang van de witte wand naar het plafond, met de bolle normalen van een kwart cirkel. `naar` wijst de hal in. */
function overgang(plekken: readonly [Punt, Punt], naar: readonly [Punt, Punt], kant: 1 | -1): Vorm {
  const vorm = new THREE.PlaneGeometry(1, 1, 1, 4);
  const [plek, normaal] = [vorm.getAttribute('position'), vorm.getAttribute('normal')];
  for (let i = 0; i < plek.count; i++) {
    const hoek = (Math.floor(i / 2) / 4) * (Math.PI / 2);
    // De volgorde van de hoeken bepaalt welke kant voor is.
    const k = (i % 2 === 0) === (kant > 0) ? 0 : 1;
    const [[v, u], [nv, nu], weg] = [plekken[k], naar[k], OVERGANG_M * (1 - Math.cos(hoek))];
    const [x, z] = [v + nv * weg, u + nu * weg];
    plek.setXYZ(i, x, plafondhoogte(x, z) + 0.01 - OVERGANG_M * (1 - Math.sin(hoek)), z);
    normaal.setXYZ(i, nv * Math.cos(hoek), -Math.sin(hoek), nu * Math.cos(hoek));
  }
  return verf(vorm, WIT);
}

/** Plint van roestvrij staal, de bovenrand van het mozaïek en de witte wand daarboven. `kant` is waar de hal ligt. */
function legRanden(plaats: Bouwplaats, lijn: readonly Punt[], kant: 1 | -1) {
  const [achter, voor] = [schuif(lijn, () => -kant * TERUG_M), schuif(lijn, () => kant * 0.012)];
  const naar = schuif(lijn, () => kant).map(([v, u], i): Punt => [v - lijn[i]![0], u - lijn[i]![1]]);
  for (let i = 1; i < lijn.length; i++) {
    const [a, b, c, d] = [lijn[i - 1]!, lijn[i]!, achter[i]!, achter[i - 1]!];
    const [p, q] = [voor[i - 1]!, voor[i]!];
    const [dv, du] = [q[0] - p[0], q[1] - p[1]];
    const graden = (Math.atan2(dv, du) * 180) / Math.PI;
    const [lengte, mv, mu] = [Math.hypot(dv, du) + 0.01, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const boven = plafondhoogte(mv, mu) + 0.25;
    plaats.lak(
      platVlak([a, b, c, d], MOZAIEK_HOOG, WIT),
      doos([0.024, 0.12, lengte], [mv, 0.085, mu], STAAL, { draai: [0, graden, 0] }),
      doos([0.02, boven - MOZAIEK_HOOG, lengte + 0.04], [(c[0] + d[0]) / 2, (boven + MOZAIEK_HOOG) / 2, (c[1] + d[1]) / 2], WIT,
        { draai: [0, graden, 0] }),
      overgang([d, c], [naar[i - 1]!, naar[i]!], kant),
    );
  }
}

/** De verlichte ruimte achter de balies, die je door de opening ziet. */
function bouwKantoor(plaats: Bouwplaats) {
  const achter = naastBaan(-KANTOOR_DIEP);
  const [begin, eind] = [4, Math.ceil(OPENING.tot / 0.7) + 2];
  for (let i = begin; i < Math.min(eind, BALIELIJN.length); i++) {
    const [a, b, c, d] = [BALIELIJN[i - 1]!, BALIELIJN[i]!, achter[i]!, achter[i - 1]!];
    const graden = (Math.atan2(c[0] - d[0], c[1] - d[1]) * 180) / Math.PI;
    const lengte = Math.hypot(c[0] - d[0], c[1] - d[1]) + 0.03;
    plaats.lak(
      doos([0.05, 2.7, lengte], [(c[0] + d[0]) / 2, 1.35, (c[1] + d[1]) / 2], WARM, { draai: [0, graden, 0] }),
      platVlak([a, b, c, d], 2.62, { ...WARM, gloed: 0.1 }),
      platVlak([a, b, c, d], 0.02, { kleur: '#6d675d', ruw: 0.9 }),
    );
    if (i % 3 === 0) {
      const [mv, mu] = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      plaats.lak(doos([1.4, 0.03, 0.1], [mv, 2.58, mu], licht('#ffe9c6', 0.9)));
    }
  }
  for (const i of [begin - 1, Math.min(eind, BALIELIJN.length) - 1]) {
    const [a, b] = [BALIELIJN[i]!, achter[i]!];
    const graden = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
    plaats.lak(doos([0.05, 2.7, KANTOOR_DIEP], [(a[0] + b[0]) / 2, 1.35, (a[1] + b[1]) / 2], WARM, { draai: [0, graden, 0] }));
  }
}

export function bouwWanden(plaats: Bouwplaats) {
  legMozaiek(plaats, NOORDWAND.slice(0, BAANBEGIN + 1));
  legMozaiek(plaats, BALIELIJN, (weg) => (weg > OPENING.van && weg < OPENING.tot ? openingBij(weg) : null));
  legMozaiek(plaats, ZUIDWAND);
  legMozaiek(plaats, KOPWAND);
  legRanden(plaats, NOORDWAND, 1);
  legRanden(plaats, ZUIDWAND, -1);
  // Iets langer dan de wand zelf, zodat er in de hoek geen kier blijft.
  const [[av, au], [bv, bu]] = KOPWAND as [Punt, Punt];
  legRanden(plaats, [[av + 0.3, au], [bv - 0.1, bu]], 1);
  bouwKantoor(plaats);
}
