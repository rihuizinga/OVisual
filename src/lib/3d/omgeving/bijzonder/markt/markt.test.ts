import * as THREE from 'three';
import { expect, test } from 'vitest';
import * as gevels from './gevels';
import * as kerk from './kerk';
import { bouwHugo } from './kerk/hugo';
import { maakMarkt } from '.';
import { wijzerstand } from './materiaal';
import * as stadhuis from './stadhuis';
import { maakMetselaar } from './vorm/metselaar';

const stand = () => ({ lampen: { value: 0 }, vrij: { value: 0 } });

function bouw({ STAPPEN }: typeof kerk | typeof stadhuis | typeof gevels, fijn: boolean) {
  const m = maakMetselaar();
  for (const stap of STAPPEN) stap(m, fijn);
  return m;
}

/** Kijkt van alle kanten naar het gebouw. Een vlak dat binnenstebuiten staat, slaat de grafische kaart over. */
function binnenstebuiten(vorm: THREE.BufferGeometry): number {
  const kanten = [THREE.FrontSide, THREE.DoubleSide].map((side) => new THREE.Mesh(vorm, new THREE.MeshBasicMaterial({ side })));
  const bol = vorm.boundingSphere!;
  let fout = 0;
  for (let i = 0; i < 700; i++) {
    // Gelijkmatig verdeeld over de bovenste helft van een bol.
    const [h, hoog] = [i * 2.39996, (i + 0.5) / 700];
    const plat = Math.sqrt(1 - hoog * hoog);
    const richting = new THREE.Vector3(Math.cos(h) * plat, hoog, Math.sin(h) * plat);
    const doel = new THREE.Vector3(((i * 7) % 21) - 10, 1 + ((i * 11) % 30), -((i * 13) % 26));
    const straal = new THREE.Raycaster(doel.clone().addScaledVector(richting, bol.radius * 3), richting.clone().negate());
    const [a, b] = kanten.map((mesh) => straal.intersectObject(mesh)[0]?.distance ?? -1);
    if (Math.abs(a! - b!) > 0.02) fout++;
  }
  return fout;
}

const GEBOUWEN = [['stadhuis', stadhuis], ['kerk', kerk], ['gevels', gevels]] as const;
test.each(GEBOUWEN)('%s staat nergens binnenstebuiten, van ver en van dichtbij', (_, gebouw) => {
  for (const fijn of [false, true]) expect(binnenstebuiten(bouw(gebouw, fijn).klaar())).toBe(0);
});

test('de hoogten kloppen met de meting', () => {
  const hoogte = (gebouw: typeof kerk | typeof stadhuis) => {
    const vorm = bouw(gebouw, false).klaar();
    vorm.computeBoundingBox();
    return vorm.boundingBox!.max.y;
  };
  expect(hoogte(kerk)).toBeCloseTo(108.75, 1);
  expect(hoogte(stadhuis)).toBeCloseTo(42.8, 0);
});

test('samen blijven ze klein genoeg voor een telefoon', () => {
  const bytes = (fijn: boolean) => [kerk, stadhuis, gevels].reduce((som, gebouw) => {
    const vorm = bouw(gebouw, fijn).klaar();
    const rijen = [...Object.values(vorm.attributes), vorm.index!] as THREE.BufferAttribute[];
    return som + rijen.reduce((deel, { array }) => deel + array.byteLength, 0);
  }, 0);
  expect(bytes(false)).toBeLessThan(0.6e6);
  expect(bytes(true)).toBeLessThan(2.4e6);
});

test('de wijzers volgen de Nederlandse tijd, ook in de zomer', () => {
  const [klein, groot] = wijzerstand(Date.UTC(2026, 11, 26, 14, 30));
  expect((klein / Math.PI) * 6).toBeCloseTo(3.5);
  expect((groot / Math.PI) * 30).toBeCloseTo(30);
  expect((wijzerstand(Date.UTC(2026, 6, 1, 14, 0))[0] / Math.PI) * 6).toBeCloseTo(4);
});

test('de fijne versie komt dichtbij en gaat ver weg weer weg', () => {
  const markt = maakMarkt(stand());
  const groep = markt.verplaats(stadhuis.PLEK)!;
  const vormen = () => groep.children.map(({ children }) => children.length);
  expect(vormen()).toEqual([1, 1, 1, 0, 0, 0]);
  markt.ververs({ x: 900, z: 0 });
  expect(vormen()).toEqual([1, 1, 1, 0, 0, 0]);
  for (let i = 0; i < 400 && markt.ververs({ x: 40, z: 0 }); i++);
  expect(vormen()).toEqual([2, 2, 2, 3, 1, 1]);
  markt.ververs({ x: 900, z: 0 });
  expect(vormen()).toEqual([1, 1, 1, 0, 0, 0]);
  expect(markt.verplaats({ lat: 52.37, lng: 4.9 })).toBeNull();
});

test('elke stap is klein, zodat het beeld niet hapert terwijl je dichterbij komt', () => {
  for (const { STAPPEN } of [kerk, stadhuis, gevels]) {
    const m = maakMetselaar();
    for (const stap of STAPPEN) {
      const eerst = m.driehoeken();
      stap(m, true);
      expect(m.driehoeken() - eerst).toBeLessThan(3600);
    }
  }
});

test('Hugo de Groot staat voor de kerk en is met sokkel ruim vijf meter hoog', () => {
  for (const fijn of [false, true]) {
    const m = maakMetselaar();
    bouwHugo(m, fijn);
    const vorm = m.klaar();
    vorm.computeBoundingBox();
    expect(vorm.boundingBox!.max.y).toBeGreaterThan(5);
    expect(vorm.boundingBox!.max.y).toBeLessThan(5.3);
    expect(vorm.boundingBox!.min.z).toBeGreaterThan(25);
  }
});
