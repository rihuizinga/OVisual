import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { ligtIn } from '../../../spoor/wereld';
import { BEKENDE_PANDEN } from '..';
import { maakCampus } from '.';
import { maakSchuifdeur } from './bieb/schuifdeur';
import { bouwBieb } from './biebbuiten';
import { bouwEwi, letterplek } from './ewi';
import { Maaksel } from './maaksel';
import { dakhoogte, EWI, GRASDAK, HOEK, KEGEL, SW2, SW2_HOOG, TRAP, VELDEN } from './maten';
import { bouwSw2 } from './sw2';
import { bouwVeldspullen, bouwVloeren } from './velden';

const maak = (bouw: (maaksel: Maaksel) => void) => {
  const maaksel = new Maaksel();
  bouw(maaksel);
  const vorm = maaksel.bouw();
  vorm.computeBoundingBox();
  return vorm;
};

test('de gebouwen zijn zo hoog als op de kaart en staan op de grond', () => {
  const [ewi, sw2, bieb] = [bouwEwi, bouwSw2, bouwBieb].map((bouw) => maak(bouw).boundingBox!) as [THREE.Box3, THREE.Box3, THREE.Box3];
  expect(ewi.max.y).toBeCloseTo(EWI.top + 5.6);
  expect(sw2.max.y).toBeCloseTo(SW2_HOOG);
  expect(bieb.max.y).toBeGreaterThanOrEqual(KEGEL.top);
  for (const doos of [ewi, sw2, bieb]) expect(doos.min.y).toBeLessThan(0.05);
});

test.each([['EWI', bouwEwi], ['SW2', bouwSw2], ['bibliotheek', bouwBieb], ['velden', bouwVloeren]] as const)(
  '%s: elk vlak is te zien vanaf de kant van zijn normaal', (_, bouw) => {
    const vorm = maak(bouw);
    const [plek, normaal, index] = [vorm.getAttribute('position'), vorm.getAttribute('normal'), vorm.index!];
    const lees = (rij: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) =>
      new THREE.Vector3().fromBufferAttribute(rij as THREE.BufferAttribute, index.getX(i));
    let fout = 0;
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [lees(plek, i), lees(plek, i + 1), lees(plek, i + 2)];
      const kruis = b.sub(a).cross(c.sub(a));
      if (kruis.length() > 1e-4 && kruis.normalize().dot(lees(normaal, i)) < 0.5) fout++;
    }
    expect(fout).toBe(0);
  },
);

test('muren van de toren kijken naar buiten', () => {
  const vorm = maak(bouwSw2);
  const [plek, normaal] = [vorm.getAttribute('position'), vorm.getAttribute('normal')];
  for (let i = 0; i < 24; i += 4) {
    const midden = [(plek.getX(i) + plek.getX(i + 1)) / 2, (plek.getZ(i) + plek.getZ(i + 1)) / 2] as const;
    expect(ligtIn([midden[0] + normaal.getX(i) * 0.3, midden[1] + normaal.getZ(i) * 0.3], [...SW2])).toBe(false);
  }
});

test('het grasdak begint bij de grond en komt uit onder de kegel', () => {
  expect(Math.min(...GRASDAK.map(dakhoogte))).toBeLessThan(0.5);
  expect(Math.max(...GRASDAK.map(dakhoogte))).toBeGreaterThan(14);
  const onder = dakhoogte([KEGEL.midden[0] - KEGEL.onder, KEGEL.midden[1]]);
  expect(onder).toBeGreaterThan(8);
  expect(ligtIn(KEGEL.midden, [...GRASDAK])).toBe(true);
});

test('de letters hangen aan de oostkant, bovenaan', () => {
  const { a, b, onder, boven } = letterplek();
  expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeCloseTo(22, 0);
  expect(b[1]).toBeLessThan(a[1]);
  expect(onder).toBeGreaterThan(EWI.kantoren - 1);
  expect(boven).toBeLessThan(EWI.top);
});

test('bij X liggen hockey, voetbal, rugby en tennis, elk zo groot als in het echt', () => {
  const van = (sport: string) => VELDEN.filter((veld) => veld.sport === sport);
  expect(van('voetbal')).toHaveLength(2);
  expect(van('rugby')).toHaveLength(2);
  for (const { lang, breed } of van('voetbal')) expect([lang > 100, breed > 64]).toEqual([true, true]);
  // De lijnen van een tennisbaan passen erop, met ruimte om te rennen.
  for (const { lang, breed } of van('tennis')) expect([lang > 30, breed > 14]).toEqual([true, true]);
  expect(maak(bouwVeldspullen).index!.count / 3).toBeLessThan(12_000);
});

test('de nagebouwde gebouwen vervangen die van het Kadaster', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  for (const bag of ['0503100000032799', '0503100000036037']) expect(BEKENDE_PANDEN[bag]?.weg).toBe(true);
  const campus = maakCampus({ lampen: { value: 0 }, vrij: { value: 0 } });
  expect(campus.verplaats({ lat: 52.37, lng: 4.9 })).toBeNull();
  // Zes delen buiten, de picknickkleden op het dak en de binnenkant van de bibliotheek.
  expect(campus.verplaats(HOEK)?.children).toHaveLength(8);
  campus.opruimen();
});

test('de buitengevel laat de ingang vrij en heeft aan weerszijden glas', () => {
  const gevel = new THREE.Mesh(maak(bouwBieb), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const [a, b] = TRAP.deur;
  const straal = (t: number) => {
    const x = a[0] + t * (b[0] - a[0]);
    const z = a[1] + t * (b[1] - a[1]);
    return new THREE.Raycaster(new THREE.Vector3(x - 1, TRAP.hoog + 1.6, z), new THREE.Vector3(1, 0, 0), 0, 7);
  };
  for (const t of [0.33, 0.5, 0.67]) expect(straal(t).intersectObject(gevel)).toHaveLength(0);
  for (const t of [0.18, 0.82]) expect(straal(t).intersectObject(gevel).length).toBeGreaterThan(0);
  gevel.geometry.dispose();
  gevel.material.dispose();
});

test('de schuifdeuren openen aan beide kanten en blijven bij de drempel vrij', () => {
  const deur = maakSchuifdeur([12, -32], false);
  const [links, rechts] = deur.groep.children;
  const dicht = rechts!.position.x;
  const { x, y, z } = deur.groep.position;
  for (const kant of [-1, 1]) {
    deur.ververs(0.2, { x: x + kant * 3, y, z });
    expect(rechts!.position.x).toBeGreaterThan(dicht);
    expect(rechts!.position.x).toBeLessThan(3 * dicht);
    deur.ververs(0, { x, y, z });
    expect(rechts!.position.x).toBeGreaterThan(3 * dicht);
    expect(links!.position.x).toBe(-rechts!.position.x);
    deur.ververs(1, { x: x + kant * 7, y, z });
    expect(rechts!.position.x).toBe(dicht);
  }
  deur.ververs(1, { x, y: y + 5, z });
  expect(rechts!.position.x).toBe(dicht);
  deur.opruimen();
});
