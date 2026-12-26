import type { Hindernis, Plaats, Vloer, Vloersoort } from '../../wereld/typen';

type Punt = [number, number];

/** Zo staan de liften in Delft: scheef, met een schacht van 2 bij 2,2 meter en een deur van 1 meter tussen stijlen. */
const DRAAI = 0.32;
export const NIVEAUS = [0, -4.2, -9];
/** De deur zit op het perron aan de andere kant dan boven. */
export const KANTEN = [1, 1, -1];

export const draai = (x: number, z: number): Punt => [x * Math.cos(DRAAI) - z * Math.sin(DRAAI), x * Math.sin(DRAAI) + z * Math.cos(DRAAI)];
const vlak = (a: number, b: number, c: number, d: number): Punt[] => [draai(a, b), draai(c, b), draai(c, d), draai(a, d)];
export const plek = (x: number, z: number, y: number): Plaats => ({ x: draai(x, z)[0], y, z: draai(x, z)[1] });

export function delftseLift(open?: (niveau: number) => boolean): { vloeren: Vloer[]; hindernissen: Hindernis[] } {
  const vloer = (id: string, soort: Vloersoort, y: number, rand: Punt[]): Vloer => ({ id, soort, vlak: rand, hoogte: () => y });
  const vloeren = NIVEAUS.flatMap((y, i): Vloer[] => {
    const k = KANTEN[i]!;
    const [a, b] = [k * 0.6, k * 1.4];
    const gat = vlak(-1.02, -1.12, 1.02, 1.12);
    return [
      { ...vloer(`hal:${i}`, i === 2 ? 'perron' : 'hal', y, vlak(-6, -6, 6, 6)), gaten: [gat] },
      vloer(`lift:a:${i}`, 'lift', y, vlak(-0.95, -1.08, 0.95, 1.08)),
      {
        ...vloer(`lift-a-deur-${i}`, 'deur', y, vlak(Math.min(a, b), -0.6, Math.max(a, b), 0.6)),
        open: open && (() => open(i)),
        wachtbaar: true,
      },
    ];
  });
  const paal = (rand: Punt[]): Hindernis => ({ vlak: rand, van: -9, tot: 2.5 });
  return {
    vloeren,
    hindernissen: [-1, 1].flatMap((k) => [
      paal(vlak(-1, k * 1.1 - 0.06, 1, k * 1.1 + 0.06)),
      ...[-1, 1].map((j) => paal(vlak(k - 0.06, Math.min(j * 0.5, j * 1.1), k + 0.06, Math.max(j * 0.5, j * 1.1)))),
    ]),
  };
}
