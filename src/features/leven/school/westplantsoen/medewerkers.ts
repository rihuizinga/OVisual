import { maakToeval } from '@/lib/3d/station/basis/tekenvel';
import type { Vorm } from '@/lib/3d/station/basis/vormen';
import { maakBlad } from '@/lib/3d/station/onderdelen/planten';
import { draai, type Bouw } from '@/lib/3d/school/bouw';
import { hanglamp, kruk, plant, rond, rondeTafel, stoel } from '@/lib/3d/school/meubels';
import { STAAL, WIT } from '@/lib/3d/school/muren';

const PAARS = '#5b3560';
const GROEN = '#12504f';

/** Het houten podium met de keuken, de koffiemachine en twee hoge tafels. */
function podium(b: Bouw) {
  b.blok(2.8, 0.015, 2.95, 5.4, 0.03, 5.7, 'hout');
  b.blok(0.42, 0.45, 3.4, 0.62, 0.9, 4.2, WIT, true);
  b.blok(0.42, 0.93, 3.4, 0.66, 0.05, 4.3, '#1c1e22');
  b.blok(0.14, 1.5, 3.4, 0.06, 1.1, 4.2, '#24272c');
  b.blok(0.3, 2.45, 3.4, 0.4, 0.85, 4.2, WIT);
  for (let i = 0; i < 7; i++) for (const y of [0.45, 2.45]) b.blok(y < 1 ? 0.74 : 0.51, y, 1.3 + i * 0.7, 0.01, 0.8, 0.02, '#c9c5ba');
  b.blok(0.42, 1.28, 1.8, 0.42, 0.66, 0.5, '#15171a');
  b.blok(0.64, 1.4, 1.8, 0.02, 0.18, 0.28, '#bfe0ef');
  b.tekst(0.66, 1.62, 1.8, 0.4, 0.1, 'Koffie', WIT, '#15171a', Math.PI / 2);
  b.blok(0.5, 1.1, 3.6, 0.05, 0.3, 0.05, '#c3c8ca');
  b.blok(3.2, 1.05, 4.4, 3, 0.08, 0.9, WIT, true);
  for (const kant of [-1, 1]) {
    b.blok(3.2 + kant * 1.46, 0.52, 4.4, 0.08, 1.04, 0.9, WIT);
    for (const x of [2.4, 3.2, 4]) kruk(b, x, 4.4 + kant * 0.68, GROEN);
  }
  for (const x of [2.6, 3.2, 3.8]) plant(b, x, 1.09, 4.4, 0.8, x === 3.2 ? '#dbe3e0' : '#c98a78');
}

/** Ranken met kleine blaadjes, die een halve meter over de rand van de pot hangen. */
function hangplant(zaad: number): Vorm[] {
  const toeval = maakToeval(zaad + 90);
  return Array.from({ length: 9 }, (_, i) => {
    const [kant, lang] = [i * 0.7 + toeval(), 0.3 + toeval() * 0.45];
    const [x, z] = [Math.cos(kant) * 0.13, Math.sin(kant) * 0.13];
    return Array.from({ length: 8 }, (__, j) => maakBlad({
      voet: [x * (1 + j * 0.03), 0.12 - j / 8 * lang, z * (1 + j * 0.03)], kant: kant + (j % 2 ? 1 : -1), schuin: 1.5,
        lang: 0.09 + toeval() * 0.05, breed: 0.055, boog: 0.8,
    }, 2, { kleur: ['#4f7f3a', '#6a9a48', '#3b6a33'][(i + j) % 3]!, ruw: 0.6 }));
  }).flat();
}

/** De lange witte tafel onder het rek met hangplanten, en de bar langs het raam. */
function midden(b: Bouw) {
  const [x, z] = [11, 3.1];
  b.blok(x, 0.74, z, 5.4, 0.06, 1.05, WIT, true);
  for (const kant of [-1, 1]) {
    b.blok(x + kant * 2.4, 0.37, z, 0.08, 0.74, 0.9, WIT);
    for (let i = -2; i <= 2; i++) stoel(b, x + i, z + kant * 0.85, -kant * Math.PI / 2, '#8f8c86', 'hout');
    b.blok(x, 2.55, z + kant * 0.5, 6, 0.05, 0.05, STAAL);
  }
  for (let i = 0; i <= 12; i++) b.blok(x - 3 + i * 0.5, 2.55, z, 0.03, 0.04, 1, STAAL);
  for (let i = 0; i < 9; i++) {
    plant(b, x - 2.7 + i * 0.67, 2.58, z + (i % 2 ? 0.25 : -0.25), 0.8, ['#d9c52e', '#d9702c', '#33373d'][i % 3]);
    b.vorm('hangplant' + i % 3, () => hangplant(i % 3), x - 2.7 + i * 0.67, 2.62, z + (i % 2 ? 0.25 : -0.25), i);
  }
  for (const d of [-1.8, 0, 1.8]) hanglamp(b, x + d, 2.05, z, 3.4, '#f0efe9', 0.17);
  b.blok(x, 1, 5.4, 8.6, 0.06, 0.5, WIT, true);
  for (let i = -4; i <= 4; i++) kruk(b, x + i * 0.95, 4.9, GROEN);
}

/** De zithoek: paarse hoekbank, bakken met palmen, ronde tafels en het scherm. */
function bistro(b: Bouw) {
  for (const z of [3, 4.5]) {
    b.blok(15.3, 0.32, z, 0.55, 0.64, 1.3, '#3a3f44', true);
    for (let i = -1; i <= 1; i++) plant(b, 15.3, 0.55, z + i * 0.38, 1.3, '#cfc4a6');
  }
  b.blok(16.2, 0.24, 3.8, 0.8, 0.44, 2.9, 'weefsel' + PAARS, true);
  b.blok(15.85, 0.6, 3.8, 0.18, 0.55, 2.9, 'weefsel' + PAARS);
  b.blok(17.6, 0.24, 5.3, 2.4, 0.44, 0.8, 'weefsel' + PAARS, true);
  b.blok(17.6, 0.6, 5.62, 2.4, 0.55, 0.18, 'weefsel' + PAARS);
  b.blok(17.7, 0.22, 3.9, 0.8, 0.42, 0.6, 'hout', true);
  plant(b, 17.7, 0.44, 3.9, 0.7, '#9cc32f');
  for (const [x, z] of [[19.9, 2.6], [20.4, 4.7]] as const) rondeTafel(b, x, z, '#d9b98a', ['#25282d']);
  b.blok(21.95, 1.75, 2.6, 0.06, 0.95, 1.7, '#15171a');
  b.blok(21.91, 1.75, 2.6, 0.02, 0.85, 1.6, '#7fb6d0');
  for (const z of [4.3, 5.1]) {
    b.blok(21.95, 1.9, z, 0.08, 0.9, 0.6, STAAL);
    for (let i = 0; i < 8; i++) b.blok(21.88, 1.6 + (i % 4) * 0.2, z + (i < 4 ? -0.14 : 0.14), 0.08, 0.24, 0.26,
      i % 2 ? '#7fa83c' : '#3f7434', false, 0, 0.3);
  }
  rond(b, 13.2, 1.08, 1.9, 0.4, 0.05, '#d9b98a');
  b.blok(13.2, 0.54, 1.9, 0.07, 1.06, 0.07, '#15171a', true);
}

/** In de hoek van de kamer, met z vanaf de gang naar de ramen. */
export function medewerkers(b: Bouw) {
  const hier = draai(b, 47.4, -5.9);
  podium(hier);
  midden(hier);
  bistro(hier);
}
