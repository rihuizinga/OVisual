import * as THREE from 'three';
import { expect, test } from 'vitest';
import { kortsteDraai } from '@/lib/rekenen/getal';
import { zetTrein } from '../../navigatie/test/dubbeldekker';
import { STIL } from '../../wereld/bediening';
import { maakKijker } from '../../wereld/spel/kijker';
import { maakSpeler } from '../../wereld/speler';
import { maakBinnenruimte } from '../plan/binnenruimte';
import { omtrekVan } from '../plan/maakPlan';
import type { Treinwereld } from '../treinwereld';
import { isBuiten } from './binnen';

const STAP_S = 1 / 30;

test.each([
  ['virm_4', 'recht vooruit', 0], ['ddz_4', 'recht vooruit', 0], ['virm_4', 'om je heen', 0.03],
] as const)('in een %s loop je naar boven, kijk je %s en blijft de camera achter je in het gangpad', (soort, _, draai) => {
  const { navigatie, plek, trein, bocht, plan, romp } = zetTrein(() => true, soort);
  navigatie.voegToe(trein);
  const vrijBinnen = maakBinnenruimte([{ begin: 0, plan, omtrek: omtrekVan(romp) }]);
  const wereld = {
    lengte: plan.lengte, naarTrein: (waar) => bocht.naarTrein(waar), naarWereld: (waar) => bocht.naarWereld(waar),
    hoekInWereld: (langs, hoek) => bocht.hoek(langs, [Math.sin(hoek), -Math.cos(hoek)]), vrijBinnen,
  } as Treinwereld;
  const boven = trein.zitplekken.reduce((een, twee) => (twee.y > een.y ? twee : een)).gang;
  const speler = maakSpeler({ ...plek, hoek: 0 });
  const camera = new THREE.PerspectiveCamera(58, 390 / 844);
  const ruimte = { dicht: (x: number, y: number, z: number) => isBuiten(wereld, { x, y, z }), precies: () => true, rijtuig: () => wereld };
  const kijker = maakKijker({ camera, belicht: () => {} }, () => ruimte, () => null);
  speler.volg(navigatie.route(plek, boven)!);
  const mis: string[] = [];
  let binnen = 0;
  const punt = new THREE.Vector3();
  while (speler.onderweg()) {
    const houding = speler.ververs(STAP_S, STIL, kijker.kijk.hoek, 5, { navigatie, landing: () => null, zweefhoogte: 45 });
    kijker.draai(draai, draai / 3);
    kijker.ververs(STAP_S, houding, { ...houding, opRoute: true });
    const ik = bocht.naarTrein(houding);
    if (Math.abs(ik.opzij) > 1) continue;
    // De eerste halve seconde schuift het beeld nog van de gewone camera naar het gangpad.
    if (++binnen < 20) continue;
    camera.updateMatrixWorld();
    const oog = bocht.naarTrein(camera.position);
    const ver = Math.hypot(oog.langs - ik.langs, oog.opzij - ik.opzij);
    // Je ziet jezelf van achteren, ook in de draai op de trap.
    const kijkt = Math.atan2(houding.x - camera.position.x, -(houding.z - camera.position.z));
    const scheef = draai === 0 ? Math.abs(kortsteDraai(kijkt - houding.hoek)) : 0;
    const [hoofd, knie] = [1.6, 0.5].map((hoog) => punt.set(houding.x, houding.y + hoog, houding.z).project(camera).y);
    if (kijker.doorEigenOgen() || Math.abs(oog.opzij) > 1.15 || ver < 0.9 || scheef > 1.4 || hoofd! > 0.95 || knie! < -1) {
      mis.push([ik.langs, oog.langs, oog.opzij, oog.hoogte, hoofd!, knie!].map((getal) => getal.toFixed(2)).join(' '));
    }
  }
  expect(speler.stand().y).toBeCloseTo(boven.y, 1);
  expect(binnen).toBeGreaterThan(60);
  expect(mis).toEqual([]);
});
