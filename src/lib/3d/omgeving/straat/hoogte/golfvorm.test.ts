import * as THREE from 'three';
import { expect, test } from 'vitest';
import { zakMetStraat } from '../../pand/hoogte';
import { laatGolven } from './golfvorm';
import { maakStraathoogte } from './straathoogte';

const midden = { lat: 52.0066680908203, lng: 4.35638904571533 };
const vlak = () => new THREE.PlaneGeometry(840, 840).rotateX(-Math.PI / 2);

test('de luchtfoto volgt de straat, met elke pixel nog op zijn plek', () => {
  const straat = maakStraathoogte(midden, 1);
  const vorm = laatGolven(vlak(), 420, midden, 1);
  const [plek, uv] = [vorm.getAttribute('position'), vorm.getAttribute('uv')];
  let laagste = 0;
  for (let i = 0; i < plek.count; i++) {
    expect(plek.getY(i)).toBeCloseTo(straat(plek.getX(i), plek.getZ(i)), 3);
    expect(uv.getX(i)).toBeCloseTo(plek.getX(i) / 840 + 0.5, 5);
    laagste = Math.min(laagste, plek.getY(i));
  }
  expect(laagste).toBeLessThan(-1.9);
  expect(plek.count / 3).toBeLessThan(10_000);
});

test('zolang de hoogte uit staat of ver van Delft blijft de foto hetzelfde vlak', () => {
  const vorm = vlak();
  expect(laatGolven(vorm, 420, midden)).toBe(vorm);
  const elders = laatGolven(vlak(), 420, { lat: 52.09, lng: 5.11 }, 1);
  expect(elders.getAttribute('position').count).toBe(6);
});

test('een huis zakt in zijn geheel met de laagste kant van de straat mee, het station blijft staan', () => {
  const straat = maakStraathoogte(midden, 1);
  const huis = [-60, 0, -30, -20, 6, -30, -60, 6, -20];
  const tegel = {
    plek: new Float32Array([...huis, ...huis]), index: new Uint32Array([0, 1, 2, 3, 4, 5]), gebouw: new Uint16Array([0, 0, 0, 1, 1, 1]),
    panden: [{ bag: 'huis', bouwjaar: 1930, glasdak: false }, { bag: 'station', bouwjaar: 2015, glasdak: false }],
  };
  zakMetStraat(tegel, { station: { opPlein: true, herkomst: 'bron' } }, straat);
  const y = [...tegel.plek].filter((_, i) => i % 3 === 1);
  const laagst = Math.min(straat(-60, -30), straat(-20, -30), straat(-60, -20));
  [laagst, 6 + laagst, 6 + laagst, 0, 6, 6].forEach((hoogte, i) => expect(y[i]).toBeCloseTo(hoogte, 4));
});
