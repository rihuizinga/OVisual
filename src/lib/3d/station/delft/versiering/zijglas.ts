import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos, type Verf } from '../../basis/vormen';
import { ZWART } from '../../onderdelen/verven';
import { NOORD_U, PLAFOND_Y, SCHACHT_V, TUSSEN_Y, VLOERDIK_Y, ZUID_U } from '../plan';

/**
 * Donkere glazen wanden langs de twee lange kanten van de tussenverdieping, met zwarte palen en een dwarslijn. Naar een foto van de
 * eigenaar: de bovenkant ligt net onder de rand boven de liftdeur, met daarboven een gladde grijze strook. De maten zijn geschat.
 */
export const GLAS_HOOG_M = 2.4;
/** Net binnen de donkere achterwand, en buiten de vloer waar je loopt. */
const GLAS_V = SCHACHT_V - 0.14;
const BOVEN_Y = TUSSEN_Y + GLAS_HOOG_M;
const ONDER_Y = PLAFOND_Y - 0.12;
/** Hart op hart van de dikke palen; op een derde ervan zit een dunne naad. */
const VAKKEN = 13;
const VAK_M = (ZUID_U - NOORD_U) / VAKKEN;
/** Waar de hal openligt hangt de grijze strook aan de rand van de halvloer; verder naar het zuiden zit hij tegen de wand. */
const [STROOK_V, VIDE_ZUID_U] = [12.16, 11];

const ACHTER: Verf = { kleur: '#3a3226', ruw: 0.75 };
const KOKER: Verf = { kleur: '#1d1c1a', ruw: 0.7 };
const GRIJS: Verf = { kleur: '#85827a', ruw: 0.55 };

/** Een recht stuk evenwijdig aan de wand, van `u0` tot `u1`. */
const langs = (v: number, [u0, u1]: readonly [number, number], [y0, y1]: readonly [number, number], dik: number, stijl: Verf) =>
  doos([dik, y1 - y0, u1 - u0], [v, y0, (u0 + u1) / 2], stijl);

function zetWand(plaats: Bouwplaats, kant: 1 | -1) {
  const [v, heel] = [kant * GLAS_V, [NOORD_U, ZUID_U] as const];
  plaats.vlak('glas').wand([[v, NOORD_U], [v, ZUID_U]], ONDER_Y, BOVEN_Y, { onder: 1 });
  plaats.lak(
    langs(kant * SCHACHT_V, heel, [ONDER_Y, BOVEN_Y], 0.02, ACHTER),
    langs(kant * (SCHACHT_V - 0.03), heel, [BOVEN_Y - 0.5, BOVEN_Y - 0.1], 0.04, KOKER),
    langs(v, heel, [BOVEN_Y - 0.1, BOVEN_Y], 0.1, ZWART),
    langs(v, heel, [TUSSEN_Y + 1.03, TUSSEN_Y + 1.08], 0.06, ZWART),
    langs(v, heel, [TUSSEN_Y, TUSSEN_Y + 0.06], 0.08, ZWART),
    langs(kant * STROOK_V, [NOORD_U, VIDE_ZUID_U], [BOVEN_Y + 0.06, -0.02], 0.03, GRIJS),
    langs(kant * (SCHACHT_V - 0.06), heel, [BOVEN_Y, VLOERDIK_Y], 0.1, GRIJS),
  );
  for (let i = 0; i <= VAKKEN; i++) {
    const u = NOORD_U + i * VAK_M;
    plaats.lak(paal(v, u, 0.1));
  }
}

const paal = (v: number, u: number, dik: number) => doos([dik, BOVEN_Y - ONDER_Y, dik], [v, ONDER_Y, u], ZWART);

export function zetZijglas(plaats: Bouwplaats) {
  plaats.laag = 'onder';
  for (const kant of [-1, 1] as const) zetWand(plaats, kant);
  // Vanaf het perron eronder zie je de dunne naden niet.
  plaats.apart((ik) => ik.y > TUSSEN_Y - 2.5, () => {
    for (const kant of [-1, 1]) {
      for (let i = 0; i < VAKKEN; i++) plaats.lak(paal(kant * GLAS_V, NOORD_U + (i + 1 / 3) * VAK_M, 0.02));
    }
  });
}
