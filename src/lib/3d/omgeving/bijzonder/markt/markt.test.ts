import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { WIT } from './kleuren';
import * as gevels from './gevels';
import * as kerk from './kerk';
import { bouwHugo, HUGO } from './kerk/hugo';
import { maakMarkt } from '.';
import { wijzerstand } from './materiaal';
import { naarMidden } from './neerzetten';
import * as oudekerk from './oudekerk';
import { SCHEEF, TOP } from './oudekerk/maten';
import * as stadhuis from './stadhuis';
import { TOREN } from './stadhuis/maten';
import { bouwToren } from './stadhuis/toren';
import { schrijf } from './vorm/letters';
import { maakMetselaar } from './vorm/metselaar';
import { bouwAlles, naarGastheer } from './vorm/stap';
import * as waag from './waag';

// Een vrijdag: dan staan er geen marktkramen.
beforeAll(() => void vi.setSystemTime(new Date('2026-07-03T12:00:00Z')));
afterAll(() => void vi.useRealTimers());

const stand = () => ({ lampen: { value: 0 }, vrij: { value: 0 } });

type Gebouw = Pick<typeof kerk, 'STAPPEN'>;

function bouw({ STAPPEN }: Gebouw, fijn: boolean) {
  const m = maakMetselaar();
  bouwAlles(m, STAPPEN, fijn);
  return m;
}

/** Kijkt van alle kanten naar het gebouw. Een vlak dat binnenstebuiten staat, slaat de grafische kaart over. */
function binnenstebuiten(vorm: THREE.BufferGeometry, stralen: number): number {
  const kanten = [THREE.FrontSide, THREE.DoubleSide].map((side) => new THREE.Mesh(vorm, new THREE.MeshBasicMaterial({ side })));
  const bol = vorm.boundingSphere!;
  vorm.computeBoundingBox();
  const { min, max } = vorm.boundingBox!;
  const maat = max.clone().sub(min);
  let fout = 0;
  for (let i = 0; i < stralen; i++) {
    // Gelijkmatig verdeeld over de bovenste helft van een bol.
    const [h, hoog] = [i * 2.39996, (i + 0.5) / stralen];
    const plat = Math.sqrt(1 - hoog * hoog);
    const richting = new THREE.Vector3(Math.cos(h) * plat, hoog, Math.sin(h) * plat);
    // Overal in het gebouw, tot halverwege de hoogte: ook in de kapellen aan de rand.
    const doel = new THREE.Vector3((i * 0.618) % 1, 0.02 + ((i * 0.377) % 0.45), (i * 0.755) % 1).multiply(maat).add(min);
    const straal = new THREE.Raycaster(doel.clone().addScaledVector(richting, bol.radius * 3), richting.clone().negate());
    const [a, b] = kanten.map((mesh) => straal.intersectObject(mesh)[0]?.distance ?? -1);
    if (Math.abs(a! - b!) > 0.02) fout++;
  }
  return fout;
}

const GEBOUWEN = [['stadhuis', stadhuis], ['kerk', kerk], ['gevels', gevels], ['Oude Kerk', oudekerk]] as const;
test.each(GEBOUWEN)('%s staat nergens binnenstebuiten, van ver en van dichtbij', (_, gebouw) => {
  expect(binnenstebuiten(bouw(gebouw, false).klaar(), 2500)).toBe(0);
  expect(binnenstebuiten(bouw(gebouw, true).klaar(), 1200)).toBe(0);
});

test('de hoogten kloppen met de meting', () => {
  const hoogte = (gebouw: Gebouw) => {
    const vorm = bouw(gebouw, false).klaar();
    vorm.computeBoundingBox();
    return vorm.boundingBox!.max.y;
  };
  expect(hoogte(kerk)).toBeCloseTo(108.75, 1);
  expect(hoogte(oudekerk)).toBeCloseTo(76, 0);
  expect(hoogte(stadhuis)).toBeCloseTo(42.8, 0);
});

test('samen blijven ze klein genoeg voor een telefoon', () => {
  const bytes = (gebouwen: readonly Gebouw[], fijn: boolean) => gebouwen.reduce((som, gebouw) => {
    const vorm = bouw(gebouw, fijn).klaar();
    const rijen = [...Object.values(vorm.attributes), vorm.index!] as THREE.BufferAttribute[];
    return som + rijen.reduce((deel, { array }) => deel + array.byteLength, 0);
  }, 0);
  expect(bytes([kerk, stadhuis, gevels], false)).toBeLessThan(0.6e6);
  expect(bytes([kerk, stadhuis, gevels], true)).toBeLessThan(2.3e6);
  expect(bytes([oudekerk, waag], false)).toBeLessThan(0.3e6);
  expect(bytes([oudekerk, waag], true)).toBeLessThan(1.2e6);
});

test('de wijzers volgen de Nederlandse tijd, ook in de zomer', () => {
  const [klein, groot] = wijzerstand(Date.UTC(2026, 11, 26, 14, 30));
  expect((klein / Math.PI) * 6).toBeCloseTo(3.5);
  expect((groot / Math.PI) * 30).toBeCloseTo(30);
  expect((wijzerstand(Date.UTC(2026, 6, 1, 14, 0))[0] / Math.PI) * 6).toBeCloseTo(4);
});

test('de fijne versie komt dichtbij en gaat ver weg weer weg', () => {
  // Een zondag: dan is er geen weekmarkt. Na de terrassen op de Markt komen die van de Beestenmarkt en hun naamborden, 270 meter verderop,
  // en daarna de straattekening en de kerstboom op het Bastiaansplein.
  vi.setSystemTime(Date.UTC(2026, 6, 5, 12));
  const markt = maakMarkt(stand());
  const groep = markt.verplaats(stadhuis.PLEK)!;
  const vormen = () => groep.children.map(({ children }) => children.length);
  expect(vormen()).toEqual([0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 2, 10, 0, 2]);
  markt.ververs({ x: 900, z: 0 });
  expect(vormen()).toEqual([0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 2, 10, 0, 2]);
  for (let i = 0; i < 2000 && markt.ververs({ x: 40, z: 0 }); i++);
  expect(vormen()).toEqual([0, 2, 2, 2, 1, 6, 0, 0, 2, 1, 5, 0, 2, 10, 0, 2]);
  markt.ververs({ x: 900, z: 0 });
  expect(vormen()).toEqual([0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 2, 10, 0, 2]);
  expect(markt.verplaats({ lat: 52.37, lng: 4.9 })).toBeNull();
  vi.useRealTimers();
});

test('Hugo staat er altijd precies één keer, ook als je bij hem wegloopt', () => {
  const markt = maakMarkt(stand());
  const groep = markt.verplaats(kerk.PLEK)!;
  const hugo = naarMidden(kerk, kerk.PLEK)(HUGO.x, HUGO.z);
  const [los, , , kerkgroep] = groep.children;
  const op = (meter: number) => {
    markt.ververs({ x: hugo[0] + meter, z: hugo[1] });
    const { drawRange, userData: { lagen: { ver, groot, klein, midden } } } = (kerkgroep!.children[1] as THREE.Mesh).geometry;
    const wisselt = drawRange.count === ver + groot + klein + midden;
    const gewoon = wisselt || drawRange.count === (drawRange.start === 0 ? ver + groot : groot + klein + midden);
    return Number(gewoon) + los!.children.length;
  };
  for (let i = 0; i < 6000 && markt.ververs({ x: hugo[0] + 4, z: hugo[1] }); i++);
  expect(los!.children).toHaveLength(1);
  for (const meter of [4, 8, 10, 20, 40, 5]) expect(op(meter), `${meter}`).toBe(1);
});

test('elke stap is klein, zodat het beeld niet hapert terwijl je dichterbij komt', () => {
  for (const { STAPPEN } of [kerk, stadhuis, gevels, oudekerk, waag]) {
    const m = maakMetselaar();
    // Het standbeeld komt kant-en-klaar binnen; overnemen gaat veel sneller dan metselen.
    for (const stap of STAPPEN) if (stap !== bouwHugo) {
      const eerst = m.driehoeken();
      while (stap(m, true));
      expect(m.driehoeken() - eerst).toBeLessThan(3600);
    }
  }
});

test('samengevoegde gebouwen blijven op hun eigen plek staan', () => {
  const midden = { lat: 52.0117, lng: 4.3594 };
  const matrix = naarGastheer(waag, stadhuis);
  const [x, , z] = new THREE.Vector3(3, 0, 5).applyMatrix4(matrix).toArray();
  const [samen, apart] = [naarMidden(stadhuis, midden)(x, z), naarMidden(waag, midden)(3, 5)];
  expect(Math.hypot(samen[0] - apart[0], samen[1] - apart[1])).toBeLessThan(0.05);
});

test('Hugo de Groot staat voor de kerk en is met sokkel ruim vijf meter hoog', () => {
  for (const fijn of [false, true]) {
    const m = maakMetselaar();
    bouwAlles(m, [bouwHugo], fijn);
    const vorm = m.klaar();
    vorm.computeBoundingBox();
    expect(vorm.boundingBox!.max.y).toBeGreaterThan(5);
    expect(vorm.boundingBox!.max.y).toBeLessThan(5.3);
    expect(vorm.boundingBox!.min.z).toBeGreaterThan(25);
  }
});

test('een woord staat met zijn midden op de gevraagde plek en leesbaar naar voren', () => {
  const m = maakMetselaar();
  schrijf(m, 'HUGO GROTIUS', { x: 2, y: 1, z: 0.5, hoog: 0.2 }, WIT);
  const vorm = m.klaar();
  vorm.computeBoundingBox();
  const { min, max } = vorm.boundingBox!;
  expect((min.x + max.x) / 2).toBeCloseTo(2, 1);
  expect([min.y, max.y].map((y) => Math.round(y * 10) / 10)).toEqual([1, 1.2]);
  const normaal = vorm.getAttribute('normal');
  for (let i = 0; i < normaal.count; i++) expect(normaal.getZ(i)).toBeCloseTo(1);
});

test('de toren van de Oude Kerk staat ongeveer twee meter scheef, naar de gracht toe', () => {
  expect(SCHEEF * TOP).toBeGreaterThan(1.8);
  expect(SCHEEF * TOP).toBeLessThan(2);
  const plek = bouw(oudekerk, false).klaar().getAttribute('position');
  const top = Array.from({ length: plek.count }, (_, i) => i).reduce((hoogste, i) => (plek.getY(i) > plek.getY(hoogste) ? i : hoogste), 0);
  expect(plek.getZ(top)).toBeCloseTo(SCHEEF * TOP, 0);
  expect(Math.abs(plek.getX(top))).toBeLessThan(0.7);
});

test('de wijzerplaat van het stadhuis steekt helemaal voor het schuine dak uit', () => {
  const m = maakMetselaar();
  bouwAlles(m, [bouwToren], true);
  const vlak = new THREE.Mesh(m.klaar(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  vlak.updateMatrixWorld();
  const { x, z, half, muur } = TOREN;
  for (const y of [0.45, 1.5, 2.5]) {
    const [raak] = new THREE.Raycaster(new THREE.Vector3(x + 0.03, muur + y, z + 20), new THREE.Vector3(0, 0, -1)).intersectObject(vlak);
    expect(raak!.point.z - z, `${y}`).toBeCloseTo(half + 0.01, 2);
  }
});
