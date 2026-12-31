import { expect, test } from 'vitest';
import { vliegpad, maakSnelvlucht } from './snelvlucht';

test('een snelle vlucht remt voor de bestemming af en kijkt ernaartoe', () => {
  for (const afstand of [10, 250, 1700]) {
    const pad = vliegpad({ x: 0, y: 70, z: 0 }, { x: afstand, z: 0 }, 0, .1);
    expect(pad(0).x).toBe(0);
    expect(pad(.5).klaar).toBe(false);
    const eind = pad(4.3);
    expect(eind.klaar).toBe(true);
    expect(eind.x).toBeCloseTo(afstand - 25);
    expect(eind.hoek).toBeCloseTo(Math.PI / 2);
    expect(eind.y).toBeCloseTo(30);
  }
});

test('bijsturen stopt de vlucht, opnieuw kiezen en een verschoven oorsprong werken samen', () => {
  const midden = { lat: 52, lng: 4.36 };
  let ik = { x: 0, y: 32, z: 0, hoek: 0 };
  const position = { x: 0, z: 0 };
  const vlucht = maakSnelvlucht({
    station: { midden }, anker: { position }, landing: { bezig: () => false },
    speler: { bezig: () => 'vliegen', stand: () => ik, verplaats: (p: typeof ik) => { ik = p; } },
    kijker: { kijk: { hoek: 0, helling: .2 }, zetZoom: () => {} },
    aarde: { dakhoogte: () => -Infinity, grondLigt: () => false },
    omgeving: {}, ligging: { thuis: () => true, inStation: () => ({ ...ik, x: ik.x - position.x }) },
  } as unknown as Parameters<typeof maakSnelvlucht>[0]);
  vlucht.begin({ ...midden, lat: 52.005 });
  vlucht.stap(.1, false);
  const tussen = ik;
  expect(tussen.z).toBeLessThan(0);
  vlucht.stap(.1, true);
  vlucht.stap(.1, false);
  expect(ik).toBe(tussen);
  vlucht.begin({ ...midden, lat: 52.005 });
  vlucht.begin({ ...midden, lat: 51.995 });
  position.x = 150;
  for (let i = 0; i < 50; i++) vlucht.stap(.1, false);
  expect(ik.x).toBeCloseTo(150);
  expect(ik.z).toBeCloseTo(531.6);
});

test('wacht op de straat en daalt af naar een vrije plek naast een geblokkeerd doel', () => {
  const midden = { lat: 52, lng: 4.36 };
  let ik = { x: 0, y: 38, z: 120, hoek: 0 };
  let klaar = false, zoom = 50;
  const vlucht = maakSnelvlucht({
    station: { midden, straat: { ligt: () => true }, grond: () => 0, navigatie: { vloerBij: () => null } },
    anker: { position: { x: 0, z: 0 } }, landing: { bezig: () => false },
    speler: { bezig: () => 'vliegen', stand: () => ik, verplaats: (p: typeof ik) => { ik = p; } },
    kijker: { kijk: { hoek: 0, helling: .2 }, zetZoom: (m: number) => { zoom = m; } },
    aarde: { dakhoogte: () => -Infinity, grondLigt: () => klaar, wachtOpBeeld: () => () => true },
    omgeving: { landing: () => ({ x: 2, y: .5, z: 3 }) }, ligging: { thuis: () => true, inStation: () => ik },
  } as unknown as Parameters<typeof maakSnelvlucht>[0]);
  vlucht.begin(midden);
  for (let i = 0; i < 50; i++) vlucht.stap(.1, false);
  expect(ik.y).toBe(30);
  expect(vlucht.vloer()).toBeNull();
  klaar = true;
  for (let i = 0; i < 30 && !vlucht.vloer(); i++) vlucht.stap(.1, false);
  expect(vlucht.vloer()).toMatchObject({ x: 2, y: .5, z: 3 });
  expect(zoom).toBe(4.6);
  expect(vlucht.doel()).toBeNull();
});
