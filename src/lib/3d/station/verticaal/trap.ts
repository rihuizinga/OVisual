import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { doos, stang, type Verf, type Vorm } from '../basis/vormen';
import { STAAL } from '../onderdelen/verven';
import { legNoppen } from '../onderdelen/geleiding';
import { hoogteOp, kast, maakBegaanbaar, meet, schuin, zetNeer, type Helling, type Loop } from './helling';
import { traptrede, verdeel } from './trede';

export interface Trapstijl {
  trede?: Verf;
  wang?: Verf;
  /** Streep op de rand van elke trede; standaard donker, op een donkere trap juist licht. */
  streep?: Verf;
  leuning?: Verf;
}

export interface Trap extends Helling, Trapstijl {
  /** Plat stuk halverwege: begin en eind, gemeten vanaf de bovenrand. */
  bordes?: readonly [number, number];
}

/** Verdeelt de hoogte over de schuine stukken, zodat elke trede even hoog is. */
export function trapLoop({ yBoven, yOnder, bordes }: Pick<Trap, 'yBoven' | 'yOnder' | 'bordes'>, lengte: number): Loop {
  if (!bordes)
    return [
      [0, yBoven],
      [lengte, yOnder],
    ];
  const schuineLengte = lengte - (bordes[1] - bordes[0]);
  const y = yBoven - ((yBoven - yOnder) * bordes[0]) / schuineLengte;
  return [
    [0, yBoven],
    [bordes[0], y],
    [bordes[1], y],
    [lengte, yOnder],
  ];
}

/** Houdt van een blok alleen de zijden over die je ziet: `boven`, of ook de kant naar beneden toe (`voor`). De rest zit in de trap. */
function zijden(vorm: Vorm, welke: readonly ('boven' | 'voor')[]): Vorm {
  const index = [...vorm.index!.array];
  return vorm.setIndex(welke.flatMap((kant) => (kant === 'boven' ? index.slice(12, 18) : index.slice(24, 30))));
}

const [DONKERE_STREEP, GELE_STREEP]: [Verf, Verf] = [{ kleur: '#2f3134', ruw: 0.7 }, { kleur: '#f3c21b', ruw: 0.7 }];

function treden(loop: Loop, breed: number, trede: Verf, streep: Verf): Vorm[] {
  const vormen: Vorm[] = [];
  const stootbord: Verf = { ...trede, kleur: trede === TREDE ? '#8f8c85' : trede.kleur };
  loop.slice(1).forEach(([w1, y1], i) => {
    const [w0, y0] = loop[i]!;
    if (y0 === y1) {
      vormen.push(doos([breed, 0.16, w1 - w0 + 0.02], [0, y0 - 0.16, (w0 + w1) / 2], trede));
      return;
    }
    const { aantal, diep, hoog } = verdeel([w0, y0], [w1, y1]);
    for (let k = 0; k < aantal; k++) {
      const [z, y] = [w0 + k * diep, y0 - (k + 1) * hoog];
      vormen.push(zijden(doos([breed, 0.045, diep + 0.03], [0, y - 0.045, z + diep / 2 + 0.01], trede), ['boven', 'voor']));
      vormen.push(zijden(doos([breed, hoog, 0.02], [0, y, z + 0.005], stootbord), ['voor']));
      // Contraststreep op de rand, voor wie slecht ziet.
      vormen.push(
        zijden(
          doos([breed, 0.006, 0.05], [0, y - 0.001, z + diep - 0.01], k === aantal - 1 || k === 0 ? GELE_STREEP : streep),
          ['boven', 'voor'],
        ),
      );
    }
  });
  return vormen;
}

function leuningen(loop: Loop, half: number, leuning: Verf): Vorm[] {
  const lengte = loop.at(-1)![0];
  return [-1, 1].flatMap((kant) => {
    const x = kant * (half - 0.1);
    return [
      ...[0.92, 0.68].flatMap((hoog) =>
        loop
          .slice(1)
          .map(([w, y], i) => stang([x, loop[i]![1] + hoog, loop[i]![0]], [x, y + hoog, w], 0.024, hoog > 0.8 ? leuning : STAAL, 8)),
      ),
      stang([x, loop[0]![1] + 0.92, 0], [x, loop[0]![1] + 0.92, -0.35], 0.026, leuning, 8),
      stang([x, loop.at(-1)![1] + 0.92, lengte], [x, loop.at(-1)![1] + 0.92, lengte + 0.35], 0.026, leuning, 8),
      ...Array.from({ length: Math.ceil(lengte / 1.5) + 1 }, (_, i) => {
        const w = Math.min(lengte, i * 1.5);
        return doos([0.025, 0.95, 0.04], [kant * (half - 0.02), hoogteOp(loop, w) - 0.05, w], STAAL);
      }),
    ];
  });
}

const TREDE: Verf = { kleur: '#c2bfb7', ruw: 0.4 };
const WANG: Verf = { kleur: '#c9ced2', ruw: 0.35, metaal: 0.6 };

/** Treden, leuningen en wangen van een recht stuk trap, met de looprichting langs +z. */
export function trapVormen(loop: Loop, breed: number, stijl: Trapstijl = {}): Vorm[] {
  const { trede = TREDE, wang = WANG, streep = DONKERE_STREEP, leuning = STAAL } = stijl;
  return [
    ...treden(loop, breed - 0.08, trede, streep),
    ...leuningen(loop, breed / 2, leuning),
    ...[-1, 1].flatMap((kant) => schuin(loop, (kant * breed) / 2, 0.05, 0.34, -0.12, wang)),
    ...schuin(loop, 0, breed - 0.05, 0.05, -0.29, wang),
  ];
}

/** Trap met treden, contraststrepen, dubbele leuningen en glas opzij. Geeft terug welk stuk vloer eronder dicht is. */
export function bouwTrap(plaats: Bouwplaats, trap: Trap): Punt[] {
  const { breed, wang = WANG } = trap;
  const { lengte, matrix, naar } = meet(trap);
  const loop = trapLoop(trap, lengte);
  zetNeer(plaats, matrix, trapVormen(loop, breed, trap));
  glasOpzij(plaats, loop, breed / 2, naar);
  const [half, eind] = [breed / 2 - 0.08, lengte + 0.3];
  legNoppen(plaats, trap.yBoven, [naar(-half, -0.9), naar(half, -0.9), naar(half, -0.3), naar(-half, -0.3)]);
  legNoppen(plaats, trap.yOnder, [naar(-half, eind), naar(half, eind), naar(half, eind + 0.6), naar(-half, eind + 0.6)]);
  kast(plaats, trap, loop, { ...wang, kleur: '#9aa0a5' });
  return maakBegaanbaar(plaats, trap, loop, { soort: 'trap', trede: (weg) => traptrede(loop, weg) });
}

/** Glasplaten naast een trap of roltrap. */
export function glasOpzij(
  plaats: Bouwplaats,
  loop: Loop,
  half: number,
  naar: (opzij: number, weg: number) => Punt,
  [laag, hoog] = [0.05, 0.86],
) {
  const glas = plaats.vlak('glas');
  for (const kant of [-1, 1]) {
    loop.slice(1).forEach(([w1, y1], i) => {
      const [w0, y0] = loop[i]!;
      const [a, b] = [naar(kant * half, w0), naar(kant * half, w1)];
      glas.vierhoek(
        [
          [a[0], y0 + laag, a[1]],
          [b[0], y1 + laag, b[1]],
          [b[0], y1 + hoog, b[1]],
          [a[0], y0 + hoog, a[1]],
        ],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      );
    });
  }
}
