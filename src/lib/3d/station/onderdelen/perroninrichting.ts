import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import type { Klokken } from '../bewegend/klokken';
import type { Schermen } from '../bewegend/schermen';
import { hangSpoornummer, hangWegwijzer, zetReclame } from './bewegwijzering';

/** Een perron zoals de inrichting het ziet: een strook met een midden, randen en plekken die vrij moeten blijven. */
export interface Perronstrook {
  id: string;
  laag: Laag;
  y: number;
  van: number;
  tot: number;
  rand: (u: number) => readonly [number, number];
  midden: (u: number) => number;
  /** Spoor aan de kant van lage v en aan de kant van hoge v; null als daar geen spoor ligt. */
  sporen: readonly [string | null, string | null];
  /** Welke sporen dat op deze plek zijn, als dat langs het perron verandert, zoals van 5a naar 5b. */
  sporenBij?: (u: number) => readonly [string | null, string | null];
  /** Is hier iets om borden aan te hangen? Zonder dit overal. */
  overdekt?: (u: number) => boolean;
  /** Trappen, liften en hun aanloop. */
  vrijhouden: readonly (readonly Punt[])[];
  /** Hoogte waar borden en klokken aan hangen. */
  plafond: number;
  /** Midden van de opgang: daar is de uitgang. */
  uitgang: number | null;
}

/** Zo dicht bij de rand mag niets staan. */
export const RAND_VRIJ_M = 1.5;
const VAK_M = 27;

type Zet = (plaats: Bouwplaats, strook: Perronstrook, v: number, u: number, nummer: number) => void;

/** Vaste volgorde langs het midden van het perron: zitten, afval, snoep, informatie, reclame. */
const VOLGORDE: readonly { op: number; ruimte: readonly [half: number, lang: number]; zet: Zet }[] = [
  {
    op: 2,
    ruimte: [0.7, 1.4],
    zet(plaats, { y }, v, u) {
      plaats.plaats('houtenBank', v + 0.36, y, u, 90);
      plaats.plaats('houtenBank', v - 0.36, y, u, 270);
    },
  },
  { op: 5.2, ruimte: [0.75, 0.4], zet: (plaats, { y }, v, u) => plaats.plaats('afvaleiland', v, y, u, 0) },
  {
    op: 7.1,
    ruimte: [0.8, 0.6],
    zet(plaats, { y }, v, u, nummer) {
      // Rug aan rug, zodat je nergens tegen een dichte achterkant aankijkt.
      if (nummer % 2 === 1) for (const kant of [1, -1]) plaats.plaats('snoepautomaat', v + kant * 0.38, y, u, kant > 0 ? 90 : 270);
    },
  },
  {
    op: 9,
    ruimte: [0.9, 0.5],
    zet: (plaats, { y, laag }, v, u, nummer) =>
      nummer % 2 === 0 ? zetReclame(plaats, { laag, v, y, u, graden: 0 }, nummer) : plaats.plaats('kaartkast', v, y, u, 0),
  },
  {
    op: 13.5,
    ruimte: [1.1, 3.4],
    zet(plaats, { y, midden, rand }, v, u, nummer) {
      const breed = rand(u)[1] - rand(u)[0];
      if (nummer % 3 === 1 && breed > 8) plaats.plaats('wachtruimte', midden(u), y, u, 90);
      else plaats.plaats('windscherm', v, y, u, 90);
    },
  },
  { op: 18.6, ruimte: [0.4, 0.4], zet: (plaats, { y }, v, u) => plaats.plaats('infozuil', v, y, u, 0) },
  {
    op: 21.4,
    ruimte: [0.7, 1.6],
    zet(plaats, { y }, v, u, nummer) {
      if (nummer % 2 === 0) plaats.plaats('steenbank', v, y, u, 90);
      else for (const kant of [1, -1]) plaats.plaats('stalenBank', v + kant * 0.36, y, u, kant > 0 ? 90 : 270);
    },
  },
  { op: 24.4, ruimte: [0.4, 0.4], zet: (plaats, { y }, v, u) => plaats.plaats('afvalbak', v, y, u, 0) },
];

export function isVrij(
  { rand, vrijhouden, van, tot }: Perronstrook,
  v: number,
  u: number,
  [half, lang]: readonly [number, number],
): boolean {
  if (u - lang < van + 2 || u + lang > tot - 2) return false;
  for (const du of [-lang, 0, lang]) {
    const [a, b] = rand(u + du);
    if (v - half < a + RAND_VRIJ_M || v + half > b - RAND_VRIJ_M) return false;
    for (const dv of [-half, 0, half]) if (vrijhouden.some((vlak) => ligtIn([v + dv, u + du], vlak))) return false;
  }
  return true;
}

/** Schermen, spoornummers, klokken en wegwijzers boven het perron. */
function hangOp(plaats: Bouwplaats, strook: Perronstrook, schermen: Schermen, klokken: Klokken) {
  const { laag, van, tot, midden, rand, sporen, plafond, uitgang, vrijhouden, overdekt } = strook;
  const boven = (v: number, u: number) => vrijhouden.some((vlak) => ligtIn([v, u], vlak));
  for (let u = van + 14, i = 0; u < tot - 10; u += VAK_M, i++) {
    const m = midden(u);
    const opzij = Math.min(2.6, (rand(u)[1] - rand(u)[0]) / 2 - 1.7);
    if (opzij < 0.6 || boven(m, u) || boven(m, u + 4)) continue;
    if (overdekt && !(overdekt(u) && overdekt(u + 12))) continue;
    const [west, oost] = strook.sporenBij?.(u) ?? sporen;
    for (const [spoor, kant] of [
      [west, -1],
      [oost, 1],
    ] as const) {
      if (!spoor) continue;
      if (i % 2 === 0) schermen.perronscherm(laag, spoor, [m + kant * Math.max(1.3, opzij - 0.4), plafond - 0.35, u], 0);
      hangSpoornummer(plaats, { laag, v: m + kant * opzij, y: plafond - 0.75, u: u + 9, graden: 0 }, spoor);
    }
    if (i % 2 === 1) klokken.hang(laag, [m, plafond - 0.85, u], 0);
    if (i % 2 === 1 && uitgang !== null) {
      // Wie naar het zuiden kijkt heeft hoge v links; op de andere kant is dat andersom.
      const links = (spoor: string | null) => (spoor ? [{ pijl: 'links' as const }, { spoor }] : []);
      const rechts = (spoor: string | null) => (spoor ? [{ spoor }, { pijl: 'rechts' as const }] : []);
      const weg = [
        { ruimte: true as const },
        { beeld: 'uitgang' as const },
        { tekst: 'Uitgang' },
        { pijl: 'rechtdoor' as const },
        { ruimte: true as const },
      ];
      const leeg = [{ ruimte: true as const }];
      const naarZuid = [...links(oost), ...(uitgang > u ? weg : leeg), ...rechts(west)];
      const naarNoord = [...links(west), ...(uitgang < u ? weg : leeg), ...rechts(oost)];
      hangWegwijzer(plaats, { laag, v: m, y: plafond - 0.55, u: u + 5, graden: 0 }, 3.4, naarZuid, naarNoord);
    }
    plaats.plaats('plafondoog', m + 0.4, plafond, u + 12, 0);
  }
}

/** Richt een perron in volgens vaste regels: alles op de middenlijn, nooit in een looproute of bij de rand. */
export function richtPerronIn(plaats: Bouwplaats, strook: Perronstrook, schermen: Schermen, klokken: Klokken) {
  const { laag, y, van, tot, midden, id, sporen } = strook;
  plaats.laag = laag;
  const eigen = sporen.filter((spoor) => spoor !== null);
  for (let vak = 0; van + vak * VAK_M < tot; vak++) {
    for (const { op, ruimte, zet } of VOLGORDE) {
      const u = van + 4 + vak * VAK_M + op;
      // Past het midden niet, bijvoorbeeld naast een trap, dan slaan we deze over.
      if (u < tot && isVrij(strook, midden(u), u, ruimte)) {
        plaats.laag = laag;
        zet(plaats, strook, midden(u), u, vak);
      }
    }
    const u = van + 4 + vak * VAK_M + 11;
    if (u > tot - 4) continue;
    const [a, b] = strook.rand(u);
    const [west, oost] = strook.sporenBij?.(u) ?? sporen;
    for (const [kant, v, spoor] of [
      [270, a + 2.1, west],
      [90, b - 2.1, oost],
    ] as const) {
      if (spoor && isVrij(strook, v, u, [0.3, 0.5])) {
        plaats.plek({ id: `wacht-${id}-${spoor}-${vak}`, soort: 'wachtplek', v, u, y, graden: kant, sporen: [spoor], vloer: id });
      }
    }
  }
  hangOp(plaats, strook, schermen, klokken);
  for (const deel of [0.2, 0.5, 0.8]) {
    const u = van + (tot - van) * deel;
    plaats.geluid('omroep', midden(u), strook.plafond, u, 45);
    plaats.plek({ id: `bord-${id}-${deel * 10}`, soort: 'vertrekbord', v: midden(u) + 1, u, y, graden: 0, sporen: eigen, vloer: id });
  }
}
