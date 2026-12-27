import * as THREE from 'three';
import { expect, test } from 'vitest';
import kaart from '@/services/omgeving/kaarten/DT.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { oppervlak } from '@/lib/wegen/grenzen';
import { pakUit } from '@/lib/wegen/inpakken';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtOp } from '../../straat/kaart/zoekGrond';
import { leesKaart } from '../../straat/kaart/leesKaart';
import { maakStationsplein } from '.';
import { kiesPlein } from './kies';
import { strooi } from './planten';
import { maakVorm, type Bak } from './bak';
import { HOOGTE, legPlein } from './vorm';

const bestand = kaart as unknown as Kaartbestand;
const grond = pakUit(bestand.grond);
const midden = bestand.plattegrond.station;
const delen = leesKaart([...grond.wegdelen, ...grond.terrein], midden);
const cirkel = { value: new THREE.Vector3(0, 0, 150) };

test('vindt het plein, de zeven plantvakken en de plaat op de echte kaart van Delft', () => {
  const plein = kiesPlein(delen, midden)!;
  expect(plein.bedden).toHaveLength(7);
  expect(plein.muren).toHaveLength(7);
  expect(plein.platen).toHaveLength(1);
  const maat = plein.lappen.reduce((som, [ring]) => som + Math.abs(oppervlak(ring!)), 0);
  expect(maat).toBeGreaterThan(600);
});

test('ergens anders komt er geen plein', () => {
  expect(maakStationsplein({ delen, midden: { lat: 52.089, lng: 5.11 }, cirkel, maand: 0 })).toBeNull();
  expect(maakStationsplein({ delen: [], midden, cirkel, maand: 0 })).toBeNull();
});

test('planten staan in de vakken, nooit op de plaat, en elke keer op dezelfde plek', () => {
  const { bedden, platen } = kiesPlein(delen, midden)!;
  const pollen = strooi(bedden, platen, 11);
  expect(pollen.length).toBeGreaterThan(1500);
  expect(pollen.every(({ plek }) => !platen.some((plaat) => ligtOp(plek, plaat)))).toBe(true);
  expect(strooi(bedden, platen, 11)).toEqual(pollen);
});

test('de muurtjes staan rechtop met hun buitenkant naar buiten', () => {
  const vierkant: Punt[] = [[0, 0], [4, 0], [4, 4], [0, 4]];
  for (const ring of [vierkant, [...vierkant].reverse()]) {
    const bak: Bak = { plek: [], normaal: [], vlak: [] };
    legPlein(bak, { lappen: [], bedden: [], platen: [], muren: [[ring]] });
    const vorm = maakVorm(bak);
    const [plek, normaal] = [vorm.getAttribute('position'), vorm.getAttribute('normal')];
    let zijkanten = 0;
    for (let i = 0; i < plek.count; i += 3) {
      if (normaal.getY(i) > 0.5) continue;
      zijkanten++;
      const hoek = (k: number) => new THREE.Vector3().fromBufferAttribute(plek, i + k);
      const [a, b, c] = [hoek(0), hoek(1), hoek(2)];
      const naarBuiten = new THREE.Vector3((a.x + b.x + c.x) / 3 - 2, 0, (a.z + b.z + c.z) / 3 - 2);
      const kijkt = b.clone().sub(a).cross(c.clone().sub(a));
      expect(kijkt.dot(naarBuiten)).toBeGreaterThan(0);
      expect(new THREE.Vector3().fromBufferAttribute(normaal, i).dot(naarBuiten)).toBeGreaterThan(0);
    }
    expect(zijkanten).toBe(8);
  }
});

test('je loopt om de plantvakken heen, en het geheel blijft licht', () => {
  const plein = maakStationsplein({ delen, midden, cirkel, maand: 6 })!;
  expect(plein.hindernissen.filter(({ van, tot }) => van === 0 && tot === HOOGTE.muur)).toHaveLength(8);
  let driehoeken = 0;
  // Zoals je het ziet als je er middenin staat: dichtbij fijn, verderop eenvoudig.
  const camera = new THREE.PerspectiveCamera();
  const [x, z] = plein.hindernissen[0]!.vlak[0]!;
  camera.position.set(x, 1.7, z);
  camera.updateMatrixWorld();
  plein.groep.updateMatrixWorld(true);
  plein.groep.traverse((deel) => deel instanceof THREE.LOD && deel.update(camera));
  plein.groep.traverseVisible((deel) => {
    if (!(deel instanceof THREE.Mesh)) return;
    driehoeken += (deel.geometry.getAttribute('position').count / 3) * (deel instanceof THREE.InstancedMesh ? deel.count : 1);
  });
  expect(driehoeken).toBeLessThan(120_000);
  plein.opruimen();
});
