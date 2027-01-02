import type { Bouw } from '@/lib/3d/school/bouw';
import { muur, STAAL, vloer, type Deur } from '@/lib/3d/school/muren';

const [BLAUW, GRIJS] = ['#1e3f7d', '#4b5560'];
const BETON = '#9da3a4';

const dicht = (op: number): Deur => ({ op, dicht: true, breed: 1, kleur: GRIJS });

/** De lokalen tussen de gang en de binnenplaats. */
function voorkant(b: Bouw) {
  vloer(b, -5.6, 0, 5.8, -17.9, BETON);
  vloer(b, -16, 0, -5.6, -17.9, '#b09a78');
  vloer(b, 8.1, 0, 17.5, -17.9, '#c9a25e');
  muur(b, 5.8, -0.1, 5.8, -17.9);
  muur(b, 8.1, -0.1, 8.1, -17.9);
  muur(b, 5.8, -9, 8.1, -9);
  muur(b, 17.5, -0.1, 17.5, -17.9);
  muur(b, 5.8, -17.9, 35.9, -17.9, { deuren: [{ op: 12.8, breed: 1.8, naam: 'Onderbouw', kleur: BLAUW }, dicht(21), dicht(25),
    dicht(30)] });
  // Metselhoek bij het raam, en het blok met magazijn, schildersruimte en toiletten.
  muur(b, -5.6, -0.1, -5.6, -6.9);
  muur(b, -5.6, -6.9, -4.1, -6.9);
  muur(b, -4.1, -6.9, -4.1, -15.9, { deuren: [dicht(-9), dicht(-12.4)] });
  muur(b, -8.2, -6.9, -8.2, -15.9, { deuren: [dicht(-10.5)] });
  muur(b, -8.2, -15.9, -4.1, -15.9);
  muur(b, -8.2, -6.9, -5.6, -6.9);
  muur(b, -16, -6.9, -16, -17.9, { deuren: [{ op: -11.2, dicht: true, breed: 2, kleur: GRIJS, naam: 'Machinale' }] });
  muur(b, -16, -6.9, -17, -6.9);
  muur(b, -17, -0.1, -17, -6.9);
  muur(b, -16, -17.9, -24.3, -17.9, { deuren: [dicht(-20)] });
  for (const x of [3.8, -4]) for (const z of [-2, -9, -15.6]) b.blok(x, 1.7, z, 0.3, 3.4, 0.3, '#d8d3c6', true);
}

/** De lange gang met daarachter auto, lokalen, installatie, metaal en lassen. */
function achterkant(b: Bouw) {
  vloer(b, -24.3, -17.9, 35.9, -20.7, '#8f8b84');
  muur(b, 35.9, -0.1, 35.9, -37.2, { deuren: [dicht(-19.3)] });
  muur(b, -24.3, -17.9, -24.3, -20.7, { deuren: [dicht(-19.3)] });
  muur(b, -24.3, -20.7, 35.9, -20.7, { deuren: [
    { op: 24, breed: 2.2, naam: 'Autotechniek', kleur: BLAUW }, dicht(11.5), dicht(2.6), { op: -14, breed: 2.2, naam: 'Metaal',
      kleur: BLAUW }, dicht(33),
  ] });
  vloer(b, 16.6, -20.7, 31.4, -37.2, '#a5a7a5');
  vloer(b, -24.3, -20.7, -5.8, -37.2, '#a5a7a5');
  for (const x of [31.4, 16.6, 8, -5.8, -24.3]) muur(b, x, -20.7, x, -37.1);
  muur(b, -24.3, -37.2, 35.9, -37.2, { kleur: 'baksteen', plint: false, dik: 0.3 });
  for (const [van, tot] of [[17, 31], [-24, -6]] as const) {
    b.blok((van + tot) / 2, 2, -37, tot - van, 1.7, 0.05, '#cfe3d3');
    for (let x = van; x <= tot; x += 1.4) b.blok(x, 2, -36.95, 0.08, 1.8, 0.08, STAAL);
  }
  // Ronde balie van de docenten, halverwege de gang.
  b.blok(-6.2, 0.5, -16.3, 6.4, 1, 0.3, BLAUW, true);
  b.blok(-6.2, 0.5, -17.6, 6.4, 1, 0.3, BLAUW, true);
  for (const x of [-9.3, -3.1]) b.blok(x, 0.5, -16.95, 0.3, 1, 1.5, BLAUW, true);
  b.blok(-6.2, 1.03, -16.95, 6.9, 0.06, 1.9, '#c9a06a');
}

export function indeling(b: Bouw) {
  voorkant(b);
  achterkant(b);
}
