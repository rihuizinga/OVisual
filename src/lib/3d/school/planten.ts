import { maakToeval } from '../station/basis/tekenvel';
import { buis, draaivorm, stang, type Vorm } from '../station/basis/vormen';
import { maakBlad } from '../station/onderdelen/planten';
import type { Bouw } from './bouw';

const GROEN = ['#3f6b35', '#56823f', '#2f5a31', '#6f9a48', '#48753a'];

/** Kamerplant met overhangend blad in een ronde pot, één meter hoog bij maat 1,4. */
export function kamerplant(groot: number, pot: string, zaad: number): Vorm[] {
  const toeval = maakToeval(zaad + 5);
  const bladeren = Array.from({ length: 22 }, (_, i) => maakBlad({
    voet: [(toeval() - 0.5) * 0.08 * groot, 0.2 * groot, (toeval() - 0.5) * 0.08 * groot], kant: i * 2.4 + toeval(),
    schuin: 0.1 + toeval() * 0.7, lang: (0.34 + toeval() * 0.32) * groot, breed: 0.085 * groot, boog: 0.5 + toeval() * 0.9,
  }, 4, { kleur: GROEN[i % 5]!, ruw: 0.55 }));
  return [
    draaivorm([[0, 0], [0.085, 0], [0.12, 0.21], [0.125, 0.22], [0.11, 0.22], [0.1, 0.19]].map(([r, h]) => [r! * groot,
      h! * groot] as const), [0, 0, 0], { kleur: pot, ruw: 0.5 }, 14),
    buis(0.1 * groot, 0.01, [0, 0.185 * groot, 0], { kleur: '#3b2f25', ruw: 1 }, 10), ...bladeren,
  ];
}

export function plant(b: Bouw, x: number, y: number, z: number, groot = 1, pot = '#c9b46a') {
  const zaad = Math.abs(Math.round(x * 7 + z * 13)) % 3;
  b.blok(x, y + 0.1 * groot, z, 0.24 * groot, 0.2 * groot, 0.24 * groot, 'geen#467739', groot > 1.4);
  b.vorm(['plant', groot, pot, zaad].join(), () => kamerplant(groot, pot, zaad), x, y, z, x * 3 + z);
}

/** Grote plant voor een bak: lange stelen met breed blad, tot drie meter hoog. */
export function palm(b: Bouw, x: number, y: number, z: number, hoog: number) {
  const zaad = Math.abs(Math.round(x * 11 + z * 5)) % 4;
  const maat = Math.round(hoog * 2) / 2;
  b.vorm(['palm', maat, zaad].join(), () => {
    const toeval = maakToeval(zaad + 31);
    return Array.from({ length: 6 }, (_, i) => {
      const [kant, top] = [i * 1.05 + toeval(), maat * (0.5 + toeval() * 0.5)];
      const [dx, dz] = [Math.cos(kant) * maat * 0.14, Math.sin(kant) * maat * 0.14];
      return [
        stang([0, 0, 0], [dx, top, dz], 0.014, { kleur: '#5b6b3a', ruw: 0.7 }, 5),
        ...Array.from({ length: 7 }, (__, j) => maakBlad({
          voet: [dx, top, dz], kant: kant + j * 0.9, schuin: 0.35 + toeval() * 0.9, lang: 0.55 + toeval() * 0.35, breed: 0.2,
            boog: 0.7 + toeval() * 0.6,
        }, 4, { kleur: GROEN[(i + j) % 5]!, ruw: 0.5 })),
      ];
    }).flat();
  }, x, y, z, x + z);
}

/** Dichte groene begroeiing op een vlak van één bij één meter: voor een haag of, rechtop, voor een groene wand. */
export function groen(b: Bouw, x: number, y: number, z: number, ry = 0, tegenMuur = false) {
  const zaad = Math.abs(Math.round(x * 5 + z * 3)) % 3;
  b.vorm(['groen', tegenMuur, zaad].join(), () => {
    const toeval = maakToeval(zaad + 77);
    return Array.from({ length: 130 }, (_, i) => {
      const [u, v] = [toeval() - 0.5, toeval()];
      const kant = tegenMuur ? Math.PI / 2 + (toeval() - 0.5) * 1.8 : toeval() * Math.PI * 2;
      const voet = tegenMuur ? [u, v, 0] as const : [u * 0.9, 0.1 + v * 0.75, (toeval() - 0.5) * 0.9] as const;
      return maakBlad({ voet, kant, schuin: 0.5 + toeval() * 0.9, lang: 0.16 + toeval() * 0.16, breed: 0.1, boog: 0.9 }, 2,
        { kleur: GROEN[i % 5]!, ruw: 0.75 });
    });
  }, x, y, z, ry);
}
