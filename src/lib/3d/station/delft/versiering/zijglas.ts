import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos, type Verf } from '../../basis/vormen';
import type { Punt } from '../../../spoor/spoorpad';
import { licht, ZWART } from '../../onderdelen/verven';
import { NOORD_U, PLAFOND_Y, SCHACHT_V, TUSSEN_Y, VLOERDIK_Y, ZUID_U } from '../plan';

/**
 * Donkere glazen wanden rond de tussenverdieping, met zwarte palen en een dwarslijn. Naar foto's van de eigenaar: de bovenkant ligt net
 * onder de rand boven de liftdeur, met daarboven een gladde grijze strook. De maten zijn geschat. Bij de
 * fietsenstalling is het helder glas met warm licht erachter. De wand achter de trappen naar de hal staat op geen foto; op beelden van de
 * hele ruimte is beneden nergens mozaïek te zien.
 */
export const GLAS_HOOG_M = 2.4;
/** Net binnen de donkere achterwand, en buiten de vloer waar je loopt. */
const GLAS_M = 0.14;
const BOVEN_Y = TUSSEN_Y + GLAS_HOOG_M;
const ONDER_Y = PLAFOND_Y - 0.12;
/** Zo ver uit het midden houdt de korte wand bij de fietsenstalling op. */
export const STALLING_V = 7.4;
/** Waar de hal openligt hangt de grijze strook aan de rand van de halvloer; verder naar het zuiden zit hij tegen de wand. */
const [STROOK_V, VIDE_ZUID_U] = [12.16, 11];

const ACHTER: Verf = { kleur: '#3a3226', ruw: 0.75 };
/** Bij de fietsenstalling kijk je door het glas in het warme licht. */
const STALLING: Verf = licht('#8f5118', 0.35);
const KOKER: Verf = { kleur: '#1d1c1a', ruw: 0.7 };
const GRIJS: Verf = { kleur: '#85827a', ruw: 0.55 };

/** Een wand langs een van de vier kanten: `langs` is de looprichting, `op` waar hij staat, `naar` de kant van de ruimte. */
interface Wand {
  langs: 'u' | 'v';
  op: number;
  naar: 1 | -1;
  heel: readonly [number, number];
  vakken: number;
  /** Wat je door het glas ziet. */
  achter: Verf;
}

/** De lange wanden, en de korte: naast de trappen naar de hal en bij de fietsenstalling, waar in het midden de deuren staan. */
export const WANDEN: readonly Wand[] = [
  { langs: 'u', op: -SCHACHT_V, naar: 1, heel: [NOORD_U, ZUID_U], vakken: 13, achter: ACHTER },
  { langs: 'u', op: SCHACHT_V, naar: -1, heel: [NOORD_U, ZUID_U], vakken: 13, achter: ACHTER },
  { langs: 'v', op: NOORD_U, naar: 1, heel: [-SCHACHT_V, SCHACHT_V], vakken: 9, achter: ACHTER },
  { langs: 'v', op: ZUID_U, naar: -1, heel: [-SCHACHT_V, -STALLING_V], vakken: 2, achter: STALLING },
  { langs: 'v', op: ZUID_U, naar: -1, heel: [STALLING_V, SCHACHT_V], vakken: 2, achter: STALLING },
];

/** Een balk langs de wand, zo ver de ruimte in, van `y0` tot `y1`. */
function langs(wand: Wand, erin: number, [y0, y1]: readonly [number, number], dik: number, stijl: Verf) {
  const { langs: as, op, naar, heel: [van, tot] } = wand;
  const [dwars, midden, lang] = [op + naar * erin, (van + tot) / 2, tot - van];
  return as === 'u'
    ? doos([dik, y1 - y0, lang], [dwars, y0, midden], stijl)
    : doos([lang, y1 - y0, dik], [midden, y0, dwars], stijl);
}

/** Een staande paal op zoveel vakken vanaf het begin. */
function paal({ langs: as, op, naar, heel: [van, tot], vakken }: Wand, vak: number, dik: number) {
  const [dwars, plek] = [op + naar * GLAS_M, van + ((tot - van) * vak) / vakken];
  return doos([dik, BOVEN_Y - ONDER_Y, dik], as === 'u' ? [dwars, ONDER_Y, plek] : [plek, ONDER_Y, dwars], ZWART);
}

function zetWand(plaats: Bouwplaats, wand: Wand) {
  const dwars = wand.op + wand.naar * GLAS_M;
  const op = (plek: number): Punt => (wand.langs === 'u' ? [dwars, plek] : [plek, dwars]);
  plaats.vlak('glas').wand([op(wand.heel[0]), op(wand.heel[1])], ONDER_Y, BOVEN_Y, { onder: 1 });
  plaats.lak(
    langs(wand, 0, [ONDER_Y, BOVEN_Y], 0.02, wand.achter),
    langs(wand, 0.03, [BOVEN_Y - 0.5, BOVEN_Y - 0.1], 0.04, KOKER),
    langs(wand, GLAS_M, [BOVEN_Y - 0.1, BOVEN_Y], 0.1, ZWART),
    langs(wand, GLAS_M, [TUSSEN_Y + 1.03, TUSSEN_Y + 1.08], 0.06, ZWART),
    langs(wand, GLAS_M, [TUSSEN_Y, TUSSEN_Y + 0.06], 0.08, ZWART),
    langs(wand, 0.06, [BOVEN_Y, VLOERDIK_Y], 0.1, GRIJS),
  );
  for (let vak = 0; vak <= wand.vakken; vak++) plaats.lak(paal(wand, vak, 0.1));
}

export function zetZijglas(plaats: Bouwplaats) {
  plaats.laag = 'onder';
  for (const wand of WANDEN) zetWand(plaats, wand);
  for (const kant of [-1, 1]) {
    plaats.lak(doos([0.03, -0.08 - BOVEN_Y, VIDE_ZUID_U - NOORD_U], [kant * STROOK_V, BOVEN_Y + 0.06, (NOORD_U + VIDE_ZUID_U) / 2], GRIJS));
  }
  // Vanaf het perron eronder zie je de dunne naden niet.
  plaats.apart((ik) => ik.y > TUSSEN_Y - 2.5, () => {
    for (const wand of WANDEN) for (let vak = 0; vak < wand.vakken; vak++) plaats.lak(paal(wand, vak + 1 / 3, 0.02));
  });
}
