import * as THREE from 'three';
import { expect, test } from 'vitest';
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
] as const)('in een %s loop je naar boven, kijk je %s en blijft de camera binnen', (soort, _, draai) => {
  const { navigatie, plek, trein, bocht, plan, romp } = zetTrein(() => true, soort);
  navigatie.voegToe(trein);
  const vrijBinnen = maakBinnenruimte([{ begin: 0, plan, omtrek: omtrekVan(romp) }]);
  const wereld = { lengte: plan.lengte, naarTrein: (waar) => bocht.naarTrein(waar), vrijBinnen } as Treinwereld;
  const boven = trein.zitplekken.reduce((een, twee) => (twee.y > een.y ? twee : een)).gang;
  const speler = maakSpeler({ ...plek, hoek: 0 });
  const camera = new THREE.PerspectiveCamera();
  const ruimte = { dicht: (x: number, y: number, z: number) => isBuiten(wereld, { x, y, z }), precies: () => true };
  const kijker = maakKijker({ camera, belicht: () => {} }, () => ruimte, () => null);
  speler.volg(navigatie.route(plek, boven)!);
  const mis: string[] = [];
  let [binnen, achterJe] = [0, 0];
  while (speler.onderweg()) {
    const houding = speler.ververs(STAP_S, STIL, kijker.kijk.hoek, 5, { navigatie, landing: () => null, zweefhoogte: 45 });
    kijker.draai(draai, draai / 3);
    kijker.ververs(STAP_S, houding, { ...houding, opRoute: true });
    const ik = bocht.naarTrein(houding);
    if (Math.abs(ik.opzij) > 1) continue;
    binnen++;
    if (!kijker.doorEigenOgen()) achterJe++;
    const oog = bocht.naarTrein(camera.position);
    if (!kijker.doorEigenOgen() && !vrijBinnen(oog)) mis.push(`${ik.langs.toFixed(1)}: ${oog.langs.toFixed(1)} ${oog.hoogte.toFixed(2)}`);
  }
  expect(speler.stand().y).toBeCloseTo(boven.y, 1);
  expect(mis).toEqual([]);
  // Opzij is er in een trein geen plek voor de camera; vooruit zie je jezelf meestal lopen.
  if (draai === 0) expect(achterJe / binnen).toBeGreaterThan(0.5);
});
