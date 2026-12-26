import * as THREE from 'three';
import { expect, it } from 'vitest';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import { maakKleerkast } from '../kleerkast';
import { maakRij } from '../plek/rij';
import { maakZicht, opZelfdeLaag } from '../plek/zicht';

const plek = (x: number, y: number, z: number) => ({ x, y, z });

it('laat iedereen om de beurt bij de kaartautomaat, tot de rij vol is', () => {
  const rij = maakRij([{ ...plek(0, 0, 0), hoek: 0 }], () => 0.5);
  expect([7, 8, 9, 10].map((nr) => rij.sluitAan(nr))).toEqual([0, 0, 0, null]);
  expect(rij.plaats(8, 0).nummer).toBe(1);
  // Wie wacht, staat achter degene die aan de beurt is.
  expect(rij.plaats(8, 0).plek.z).toBeGreaterThan(rij.plaats(7, 0).plek.z);
  rij.verlaat(7);
  expect(rij.plaats(8, 0).nummer).toBe(0);
});

it('laat niemand verschijnen vlak achter je, in beeld, of langs een trap', () => {
  const camera = new THREE.PerspectiveCamera(60, 0.5, 0.1, 400);
  const { ziet, teken } = maakZicht(() => plek(0, 0, 0), camera);
  expect(ziet(plek(0, 0, -60))).toBe(true);
  expect(ziet(plek(0, 0, 60))).toBe(false);
  expect(ziet(plek(0, 0, 10))).toBe(true);
  // Achter je hoeft iemand niet getekend te worden.
  expect(teken(plek(0, 0, 10))).toBe(false);
  expect(opZelfdeLaag(plek(0, 0, 0), plek(5, -4.2, 5))).toBe(true);
  expect(opZelfdeLaag(plek(0, 0, 0), plek(5, -9, 5))).toBe(false);
});

it('geeft kleren terug aan de kast en gebruikt niet te veel verschillende vormen', () => {
  const kast = maakKleerkast(60, true, maakGemengdToeval(4));
  const iemand = kast.pak('koffer');
  expect(iemand.accessoires.koffer).toBeTruthy();
  kast.geefTerug(iemand);
  expect(kast.alles).toContain(iemand);
  expect(new Set(kast.alles.map(({ kleding }) => kleding.jas.soort)).size).toBeLessThanOrEqual(7);
  expect(kast.alles.length).toBeGreaterThan(60);
});
