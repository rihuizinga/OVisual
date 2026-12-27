import type { Punt } from '../../spoor/spoorpad';
import type { Bak, Rijstand } from '../binnen/ligging';
import { rond, stoelblok } from '../soort/stadsbus';
import type { Voertuigsoort } from '../soort/typen';
import type { Busweg } from '../weg/busweg';
import { BESTUURDER, KNOP_Y, LEZER_Y, lezersIn, palenIn, stoelenIn } from './inhoud';
import { alleDeuren, BAK, BAKKEN, BINNEN, CABINE_M, HALF, HOOG, LANG, VLOER, type Baksoort } from './maten';

/** Elke bak ligt met zijn voorkant en zijn achterkant op het spoor, dus de tram buigt mee in de bocht. */
export function standOp(weg: Busweg, langs: number): Rijstand & { stuur: number } {
  const punten = Array.from({ length: BAKKEN.length + 1 }, (_, i) => weg.plekOp(langs - i * BAK));
  const bakken = BAKKEN.map((_, i): Bak => {
    const [voor, achter] = [punten[i]!, punten[i + 1]!];
    return { van: i * BAK, stand: { x: voor.x, y: weg.y, z: voor.z, hoek: Math.atan2(voor.x - achter.x, achter.z - voor.z) } };
  });
  return { ...bakken[0]!.stand, bakken, stuur: 0 };
}

/** Van een plek in een bak naar een plek in de hele tram. */
const inTram = (bak: number, x: number, z: number): Punt =>
  (BAKKEN[bak]!.om ? [-x, (bak + 1) * BAK - z] : [x, bak * BAK + z]);
const overal = (plekken: (soort: Baksoort) => readonly (readonly [number, number])[]): Punt[] =>
  BAKKEN.flatMap(({ soort }, bak) => plekken(soort).map(([x, z]) => inTram(bak, x, z)));

const DEUREN = ([1, -1] as const).flatMap((kant) => alleDeuren(kant).map(({ van, tot }) => ({ van, tot, kant })));
const PALEN = overal(palenIn);
const LEZERS = overal(lezersIn);
const STOELEN = BAKKEN.flatMap(({ soort, om }, bak) => stoelenIn(soort).map(({ x, z, vloer, terug }) => {
  const [tx, tz] = inTram(bak, x, z);
  return { x: tx, z: tz, vloer, terug: terug !== om };
}));

const deurBij = (x: number, z: number) => {
  const ver = DEUREN.map(({ van, tot, kant }) => (kant === Math.sign(x) ? Math.abs((van + tot) / 2 - z) : Infinity));
  return ver.indexOf(Math.min(...ver));
};
/** De vloer heeft een punt bij elk scharnier, zodat hij in een flauwe bocht meebuigt. */
const LANGS = [CABINE_M, BAK, BAK * 2, BAK * 3, LANG - CABINE_M];

/** De Avenio van HTM op lijn 19: vier bakken, overal een lage vloer. */
export const TRAM: Voertuigsoort = {
  naam: 'tram', lang: LANG, half: HALF, binnen: BINNEN, dak: HOOG.kast, plafond: HOOG.plafond, vloer: VLOER,
  deuren: DEUREN, deurnamen: ['De voorste deur', 'De tweede deur', 'De derde deur', 'De vierde deur', 'De achterste deur'],
  kniel: 0, neus: 0, begin: LANG + 1, standOp,
  vloeren: [{
    id: 'vloer', soort: 'trein', hoogte: () => VLOER,
    vlak: [...LANGS.map((z): Punt => [-BINNEN, z]), ...[...LANGS].reverse().map((z): Punt => [BINNEN, z])],
  }],
  vloerIn: () => VLOER,
  blokken: [
    { x0: -BINNEN, x1: BINNEN, z0: 0, z1: CABINE_M + 0.03, van: VLOER, tot: VLOER + 2 },
    { x0: -BINNEN, x1: BINNEN, z0: LANG - CABINE_M - 0.03, z1: LANG, van: VLOER, tot: VLOER + 2 },
    ...STOELEN.map(stoelblok),
    ...PALEN.map(([x, z]) => rond(x, z, 0.03, VLOER, 2)),
    ...LEZERS.map(([x, z]) => rond(x, z, 0.06, VLOER, 1.2)),
  ],
  stoelen: STOELEN,
  lezers: LEZERS.map(([x, z]) => ({ x, z, deur: deurBij(x, z) })),
  lezerY: LEZER_Y,
  stopknoppen: PALEN.map(([x, z]) => [x, KNOP_Y, z] as const),
  bestuurder: BESTUURDER,
  cabines: [{ rechts: BINNEN, van: 0, tot: CABINE_M }, { rechts: BINNEN, van: LANG - CABINE_M, tot: LANG }],
  achterWand: 0,
};
