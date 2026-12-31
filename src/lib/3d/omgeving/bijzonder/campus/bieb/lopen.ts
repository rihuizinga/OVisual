import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import { maakProjectie } from '../../../../spoor/wereld';
import type { Punt } from '../../../../spoor/spoorpad';
import type { Hindernis, Vloer } from '../../../../wereld/typen';
import { dakhoogte, GRASDAK, HOEK, TRAP } from '../maten';
import { RUITEN } from './glasplan';
import {
  BALIE, BANKEN, BLAD, BLADEN, KANTINE, KAST, KASTEN, KOLOMMEN, LANGE_TAFEL, PLANTEN, POTEN, RONDE_TAFELS, RUGGEN, STUDIE,
} from './meubels';
import {
  cirkel, deelVan, DEUR, gatBoven, HAL_Y, HALRAND, kegelstraal, plek, RINGEN, rond, sector, TRAPDELEN, trapdeel, traplijn,
  treden, VLUCHTEN, WAND_M,
} from './plan';

const BEREIK_KM = 3;
/** Zo ver blijf je van de rand van een vloer in de kegel. */
const RAND_M = 0.15;
/** Onder een trap kom je hier niet: je zou je hoofd stoten. */
const [LAAG_M, HOOFD_M] = [0.8, 2.3];
/** In de kegel passen de treden precies: een trede dieper kun je niet door de vloer. */
const GRAS_OPRIT_M = 2.6;

type Hoogte = (p: Punt) => number;
interface Vlak extends Pick<Vloer, 'id' | 'soort' | 'laag'> {
  vlak: readonly Punt[];
  gaten?: readonly (readonly Punt[])[];
  y: Hoogte;
  trede?: { y: Hoogte; optrede: number; aantrede: number };
}

/** De brede buitentrap, met bovenaan een bordes tot in het portaal. */
function buitentrap(): Vlak[] {
  const [[a, b], [c, d]] = [traplijn(-0.03), traplijn(TRAP.deel)];
  const [[e, f], deel] = [traplijn(1.012), (p: Punt) => Math.min(1, Math.max(0, trapdeel(p) / TRAP.deel))];
  const trede = (p: Punt) => (Math.min(TRAP.treden,
    Math.floor(deel(p) * TRAP.treden + 1)) * TRAP.hoog) / TRAP.treden * Math.sign(trapdeel(p) > 0 ? 1 : 0);
  return [
    { id: 'bieb:trap', soort: 'trap', laag: 'steen', vlak: [a, b, d, c], y: (p) => deel(p) * TRAP.hoog, trede: { y: trede,
      optrede: 0.18, aantrede: 1.2 } },
    { id: 'bieb:bordes', soort: 'straat', laag: 'steen', vlak: [c, d, f, e], y: () => HAL_Y },
  ];
}

function binnentrappen(): Vlak[] {
  return VLUCHTEN.map((vlucht, nr): Vlak => {
    const [[laag, hoog], [van, tot], straal, aantal] = [vlucht.hoog, vlucht.hoek, vlucht.straal, treden(vlucht)];
    const deel = (p: Punt) => deelVan(vlucht, p);
    return {
      id: `bieb:trap-${nr + 1}`, soort: 'trap', laag: 'steen', vlak: sector(van - 1, tot + 2.5, straal, 14),
      y: (p) => laag + (hoog - laag) * deel(p),
      trede: {
        y: (p) => laag + ((hoog - laag) * (deel(p) > 0 ? Math.min(aantal, Math.floor(deel(p) * aantal) + 1) : 0)) / aantal,
        optrede: (hoog - laag) / aantal, aantrede: (((tot - van) / aantal) * Math.PI * (straal[0] + straal[1])) / 360,
      },
    };
  });
}

/** Het gras begint in het zuidwesten op de grond; daar loop je het dak op. */
export const OPRIT = ((): readonly Punt[] => {
  const [a, b] = [GRASDAK[6]!, GRASDAK[7]!];
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, nz] = [((b[1] - a[1]) / lang) * GRAS_OPRIT_M, (-(b[0] - a[0]) / lang) * GRAS_OPRIT_M];
  return [a, b, [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]];
})();
export function oprithoogte(p: Punt): number {
  const [a, b] = OPRIT as [Punt, Punt];
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ver = Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / lang;
  return dakhoogte(p) * Math.max(0, 1 - ver / GRAS_OPRIT_M);
}

const VLAKKEN: readonly Vlak[] = [
  ...buitentrap(),
  { id: 'bieb:hal', soort: 'hal', laag: 'tegel', vlak: HALRAND, y: () => HAL_Y },
  ...RINGEN.map(({ y, gat }, nr): Vlak => ({
    id: `bieb:ring-${nr + 1}`, soort: 'hal', laag: 'tapijt', vlak: cirkel(kegelstraal(y) - WAND_M - RAND_M, 40),
    gaten: [cirkel(gat + RAND_M, 24), sector(...gatBoven(nr), VLUCHTEN[nr]!.straal)], y: () => y,
  })),
  ...binnentrappen(),
  { id: 'bieb:dak', soort: 'straat', laag: 'gras', vlak: GRASDAK, gaten: [cirkel(14, 32)], y: dakhoogte },
  { id: 'bieb:oprit', soort: 'straat', laag: 'gras', vlak: OPRIT, y: oprithoogte },
];

const paal = (midden: Punt, r: number, van: number, tot: number): Hindernis => ({
  vlak: [0, 1, 2, 3, 4, 5].map((i): Punt => [midden[0] + Math.sin(i * 1.047) * r, midden[1] + Math.cos(i * 1.047) * r]), van, tot,
});
const doos = ([u, v]: Punt, [b, d]: Punt, hoog: number): Hindernis =>
  ({ vlak: [plek(u - b, v - d), plek(u + b, v - d), plek(u + b, v + d), plek(u - b, v + d)], van: HAL_Y, tot: HAL_Y + hoog });

/** Onder een oplopende trap: per stukje een blok, tot net onder de treden. */
function onderTrap(stukken: number, vlak: (van: number, tot: number) => readonly Punt[], [laag, hoog]: readonly [number,
  number], massief = false): Hindernis[] {
  return Array.from({ length: stukken }, (_, i) => ({ i, onder: ((hoog - laag) * i) / stukken })).flatMap(({ i, onder }) =>
    (onder < LAAG_M || (!massief && onder > HOOFD_M) ? [] :
      [{ vlak: vlak(i / stukken, (i + 1) / stukken), van: laag - 0.5, tot: laag + onder - 0.35 }]));
}

function pui(): Hindernis[] {
  const [a, b] = traplijn(1);
  const punt = (t: number, uit: number): Punt => [a[0] + (b[0] - a[0]) * t + uit, a[1] + (b[1] - a[1]) * t];
  return ([[0, DEUR[0]], [DEUR[1], 1]] as const).map(([van, tot]) => (
    { vlak: [punt(van, -0.08), punt(tot, -0.08), punt(tot, 0.08), punt(van, 0.08)], van: HAL_Y, tot: HAL_Y + 3.2, glas: true }));
}

/** Onder het hoge dak mag de landingszoeker geen straat vinden. Laat de lage grasoprit vrij. */
function sokkel(): Hindernis {
  const rand = GRASDAK.flatMap((a, i) => {
    const b = GRASDAK[(i + 1) % GRASDAK.length]!;
    const [ya, yb] = [dakhoogte(a), dakhoogte(b)];
    const punten: Punt[] = ya > 1.6 ? [a] : [];
    if ((ya > 1.6) !== (yb > 1.6)) {
      const t = (1.6 - ya) / (yb - ya);
      punten.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
    return punten;
  });
  return { vlak: rand, van: -1, tot: 0.75 };
}

/** Een smalle strook per stuk handregel. Onder de hoge treden blijft de vloer vrij. */
function leuningen(): Hindernis[] {
  return VLUCHTEN.flatMap(({ hoog: [laag, hoog], hoek: [van, tot], straal }, nr) => {
    const [begin, eind] = gatBoven(nr);
    const [r0, r1] = straal;
    const bijGat = (vlak: Punt[]) => ({ vlak, van: hoog, tot: hoog + 1 });
    const dwars = 3 / r0;
    const langs = straal.flatMap((r) => Array.from({ length: TRAPDELEN }, (_, i) => {
      const hoek = (k: number) => van + (tot - van) * k / TRAPDELEN;
      const y = (k: number) => laag + (hoog - laag) * k / TRAPDELEN;
      return { vlak: sector(hoek(i), hoek(i + 1), [r - 0.055, r + 0.055], 1), van: y(i), tot: y(i + 1) + 1 };
    }));
    return [
      ...langs,
      bijGat(sector(begin, eind, [r0 - 0.11, r0], 5)),
      bijGat(sector(begin, eind, [r1, r1 + 0.11], 5)),
      bijGat(sector(begin - dwars, begin + dwars, straal, 1)),
    ];
  });
}

function hindernissen(): Hindernis[] {
  const { u, v, half } = LANGE_TAFEL;
  return [
    ...pui(), sokkel(), ...leuningen(),
    ...RUITEN.map(([[a, b], [c, d]]) => {
      const schaal = 0.045 / Math.hypot(c - a, d - b);
      const [x, z] = [(b - d) * schaal, (c - a) * schaal];
      const vlak = [plek(a + x, b + z), plek(a - x, b - z), plek(c - x, d - z), plek(c + x, d + z)];
      return { vlak, van: HAL_Y, tot: HAL_Y + 3, glas: true };
    }),
    ...onderTrap(TRAP.treden, (van, tot) => {
      const [[a, b], [c, d]] = [traplijn(van * TRAP.deel), traplijn(tot * TRAP.deel)];
      return [a, b, d, c];
    }, [0, HAL_Y], true),
    // Het bordes en de hal rusten op een gesloten sokkel. De kaart bevat hieronder nog straat.
    ...VLAKKEN.filter(({ id }) => id === 'bieb:bordes' || id === 'bieb:hal')
      .map(({ vlak }) => ({ vlak, van: -1, tot: HAL_Y - 0.35 })),
    ...VLUCHTEN.flatMap(({ hoog, hoek: [van, tot], straal }) =>
      onderTrap(12, (a, b) => sector(van + (tot - van) * a, van + (tot - van) * b, straal, 1), hoog)),
    ...RINGEN.filter(({ stoelen }) => stoelen > 0).flatMap(({ y, gat }) => Array.from({ length: 16 }, (_, i): Hindernis =>
      ({ vlak: sector(i * 22.5, (i + 1) * 22.5, [gat, gat + BLAD.tot], 1), van: y, tot: y + BLAD.hoog }))),
    ...RONDE_TAFELS.map((tafel) => paal(plek(...tafel), 0.72, HAL_Y, HAL_Y + 0.75)),
    doos([KANTINE.u - 1.6, KANTINE.v], [0.26, KANTINE.half[1]], 2.85),
    doos([KANTINE.u, KANTINE.v], KANTINE.half, 1.4),
    doos([BALIE.u, BALIE.v], [0.43, 0.43], 1.95),
    doos([u, v], [...half], 0.75),
    ...STUDIE.map((tafel) => doos([tafel.u, tafel.v], tafel.half, 0.76)),
    ...BANKEN.flatMap((x) => [
      ...RUGGEN.map((rij) => doos([x, rij], [2.28, 0.65], 1.46)),
      ...BLADEN.map((rij) => doos([x, rij], [2.2, 0.51], 0.76)),
    ]),
    ...KASTEN.map(({ van, tot, v: rij }) => doos([(van + tot) / 2, rij], [(tot - van) / 2, KAST.half], KAST.hoog)),
    ...KOLOMMEN.map((kolom) => paal(plek(...kolom), 0.24, HAL_Y, HAL_Y + 5)),
    ...PLANTEN.map((plant) => paal(plek(...plant), 0.3, HAL_Y, HAL_Y + 1.4)),
    ...POTEN.map(({ onder, r }) => paal(rond(onder, r + 0.5), 0.35, HAL_Y, HAL_Y + 2)),
    ...Array.from({ length: 11 }, (_, i): Hindernis => {
      const [van, stap] = [BALIE.hoek[0], (BALIE.hoek[1] - BALIE.hoek[0]) / 11];
      const punten = (r: number) => [0, 1].map((k): Punt => {
        const h = ((van + (i + k) * stap) * Math.PI) / 180;
        return plek(BALIE.u + Math.sin(h) * r, BALIE.v - Math.cos(h) * r);
      });
      return { vlak: [...punten(BALIE.straal[0]), ...punten(BALIE.straal[1]).reverse()], van: HAL_Y, tot: HAL_Y + BALIE.hoog };
    }),
    // De stalen trap naar de kantoren is alleen om te zien.
    doos([-12.8, 25.2], [2.9, 0.75], 2.2),
  ];
}

/** Waar de campus ligt, gezien vanaf dit middelpunt; null als dat te ver weg is. */
export function campusplek(midden: Coordinaat): Punt | null {
  return afstandKm(HOEK, midden) > BEREIK_KM ? null : maakProjectie(midden)([HOEK.lat, HOEK.lng]);
}

/** Alle vloeren van de bibliotheek en het gras erbovenop, in meters rond dit middelpunt. */
export function biebVloeren(midden: Coordinaat): { vloeren: Vloer[]; hindernissen: Hindernis[] } {
  const hoek = campusplek(midden);
  if (!hoek) return { vloeren: [], hindernissen: [] };
  const [ox, oz] = hoek;
  const schuif = (rand: readonly Punt[]) => rand.map(([x, z]): Punt => [x + ox, z + oz]);
  const terug = (hoogte: Hoogte) => (x: number, z: number) => hoogte([x - ox, z - oz]);
  return {
    vloeren: VLAKKEN.map(({ vlak, gaten, y, trede, ...rest }): Vloer => ({
      ...rest, vlak: schuif(vlak), ...(gaten && { gaten: gaten.map(schuif) }), hoogte: terug(y),
      ...(trede && { trede: (x, z) => ({ hoogte: trede.y([x - ox, z - oz]), optrede: trede.optrede, aantrede: trede.aantrede }) }),
    })),
    hindernissen: hindernissen().map((ding) => ({ ...ding, vlak: schuif(ding.vlak) })),
  };
}
