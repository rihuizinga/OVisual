import * as THREE from 'three';
import { expect, test } from 'vitest';
import { bouwInrichting, type Meubel } from './inrichting';
import { doos } from './vormen';

const VERF = { kleur: '#ffffff' };
const kast: Meubel = {
  dichtbij: doos([1, 1, 1], [0, 0, 0], VERF),
  ver: doos([1, 1, 1], [0, 0, 0], VERF),
  hoogte: 1,
};

test('een meubel verderop geeft de schaduw van zijn eenvoudige vorm, en staat daarna weer fijn in beeld', () => {
  const stof = new THREE.MeshBasicMaterial();
  const plek = (z: number) => ({ naam: 'kast', x: 0, y: 0, z, hoek: 0 });
  const werk = bouwInrichting({ kast }, [plek(3), plek(20), plek(60)], stof, stof);
  let stap = werk.next();
  while (!stap.done) stap = werk.next();
  const { groep, ververs } = stap.value;
  ververs({ x: 0, y: 0, z: 0 });
  const reeks = groep.children[0] as THREE.BatchedMesh;
  const vormen = () => [0, 1, 2].map((id) => reeks.getGeometryIdAt(id));
  const zichtbaar = () => [0, 1, 2].map((id) => reeks.getVisibleAt(id));
  const [fijn, , grof] = vormen();
  expect(vormen()).toEqual([fijn, fijn, grof]);
  const camera = new THREE.OrthographicCamera();
  const schaduw = [{ isWebGPURenderer: true }, reeks, camera, camera, reeks.geometry, stof, null] as unknown as
    Parameters<typeof reeks.onBeforeShadow>;
  reeks.onBeforeShadow(...schaduw);
  expect(vormen()).toEqual([fijn, grof, grof]);
  expect(zichtbaar()).toEqual([true, true, false]);
  reeks.onAfterShadow(...schaduw);
  expect(vormen()).toEqual([fijn, fijn, grof]);
  expect(zichtbaar()).toEqual([true, true, true]);
});
