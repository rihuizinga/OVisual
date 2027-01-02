import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import type { Coordinaat } from '@/services/ov/types';
import { maakTerugprojectie } from '../../../spoor/wereld';
import type { Kaartstuk } from '../kaart/leesKaart';
import { splitsKaart, splitsSpullen } from './splits';
import { maakVerderop } from './verderop';

// Een kroon wordt geschilderd, en dat kan alleen in een echte browser.
vi.mock('../../spullen/kroonbeeld', async (echt) => ({ ...(await echt<object>()), maakKroonbeeld: () => new THREE.Texture() }));

const DELFT: Coordinaat = { lat: 52.0066, lng: 4.3565 };
const op = (x: number, z: number): [number, number] => {
  const { lat, lng } = maakTerugprojectie(DELFT)([x, z]);
  return [lat, lng];
};
const stuk = (x0: number, x1: number, z0: number, z1: number, laag?: string): Kaartstuk => ({
  laag, functie: laag ? 'waterloop' : 'voetpad', oppervlak: null, hoogte: 0,
  randen: [[op(x0, z0), op(x1, z0), op(x1, z1), op(x0, z1), op(x0, z0)]],
});
const [PLEIN, NAAD] = [stuk(-40, 40, -40, 40), stuk(0, 8, -500, -300)];
const [MARKT, GRACHT] = [stuk(100, 200, -600, -500), stuk(210, 220, -700, -450, 'water')];

test('elk stuk kaart hoort bij het station of bij het centrum, en wat doorloopt staat er verderop ook bij', () => {
  const ernaast = [MARKT, GRACHT, { ...NAAD, elders: true }];
  expect(splitsKaart([PLEIN, NAAD, MARKT, GRACHT], DELFT)).toEqual({ bij: [PLEIN, NAAD], verderop: ernaast });
  // Een gracht die van het station naar het centrum loopt, staat er verderop ook bij: daar liggen bruggen en kades aan.
  const lang = stuk(50, 60, -600, 0, 'water');
  expect(splitsKaart([lang, MARKT], DELFT)).toEqual({ bij: [lang], verderop: [MARKT, { ...lang, elders: true }] });
  expect(splitsKaart([lang], DELFT)).toEqual({ bij: [lang], verderop: [] });
  const { bij, verderop } = splitsSpullen({ boom: [op(10, -100), op(10, -500)], bank: [op(400, 0)] }, DELFT);
  expect([bij.boom!.length, bij.bank!.length, verderop.boom!.length, verderop.bank!.length]).toEqual([1, 0, 1, 1]);
});

function maak() {
  const grond = { foto: new THREE.Texture(), cirkel: { value: new THREE.Vector3() }, zetCirkel: vi.fn() };
  const bijHindernissen = vi.fn();
  let spullen: { bank: [number, number][] } | null = null;
  const ver = maakVerderop({
    midden: DELFT, stukken: [MARKT, GRACHT], spullen: () => spullen, grond, straal: 1500, vraagBeeld: vi.fn(), bijHindernissen,
  });
  const loop = (x: number, z: number) => ver.volg([x, z], { x, y: 1.7, z });
  return { ver, grond, bijHindernissen, loop, zet: () => void (spullen = { bank: [op(150, -550)] }) };
}

test('de straat van het centrum komt pas in de buurt, en gaat weer weg als je ver genoeg terug bent', async () => {
  const { ver, grond, loop } = maak();
  loop(0, 0);
  expect(ver.groep.children).toHaveLength(0);
  await vi.waitFor(() => {
    loop(100, -370);
    expect(ver.groep.children).toHaveLength(1);
  });
  // Rond de grens blijft hij liggen, anders wordt hij steeds opnieuw gebouwd.
  loop(100, -280);
  expect(ver.groep.children).toHaveLength(1);
  loop(100, 0);
  expect(ver.groep.children).toHaveLength(0);
  expect(grond.zetCirkel).toHaveBeenLastCalledWith(0, 0, 0);
});

test('bankjes mogen later komen dan de straat en melden waar je omheen moet', async () => {
  const { bijHindernissen, loop, zet } = maak();
  loop(150, -450);
  expect(bijHindernissen).not.toHaveBeenCalled();
  zet();
  await vi.waitFor(() => {
    loop(150, -451);
    expect(bijHindernissen).toHaveBeenCalled();
  });
  loop(150, -452);
  expect(bijHindernissen).toHaveBeenCalledTimes(1);
  expect(bijHindernissen.mock.calls[0]![0]).toHaveLength(1);
});

test('een aanbouw komt pas in beeld als hij af is, en gaat weer weg zonder gat in de straat', async () => {
  const { ver, grond, bijHindernissen, loop, zet } = maak();
  zet();
  await vi.waitFor(() => {
    loop(150, -550);
    expect(bijHindernissen).toHaveBeenCalled();
  });
  const oud = ver.groep.children[0];
  const erbij = vi.fn();
  ver.breidUit({ stukken: [stuk(100, 200, -1000, -600)], spullen: { bank: [op(150, -800)] }, bijHindernissen: erbij });
  // De oude straat ligt er nog, en de nieuwe raakt de foto eronder niet aan.
  expect(ver.groep.children).toEqual([oud]);
  await vi.waitFor(() => {
    loop(150, -550);
    expect(ver.groep.children[0]).not.toBe(oud);
  });
  expect(ver.groep.children).toHaveLength(1);
  expect(grond.zetCirkel).not.toHaveBeenLastCalledWith(0, 0, 0);
  // Om het bankje dat er al stond hoeft niemand twee keer heen.
  expect(bijHindernissen).toHaveBeenCalledTimes(1);
  expect(erbij.mock.calls.map(([lijst]) => lijst.length)).toEqual([1]);
  // Ook ver in het nieuwe stuk blijft de straat liggen.
  loop(150, -1100);
  expect(ver.groep.children).toHaveLength(1);

  const nieuw = ver.groep.children[0];
  ver.breidUit(null);
  await vi.waitFor(() => {
    loop(150, -550);
    expect(ver.groep.children[0]).not.toBe(nieuw);
  });
  expect(ver.groep.children).toHaveLength(1);
  // Het bankje bij de Markt staat er al; nog een keer melden zou het dubbel in de weg zetten.
  expect(bijHindernissen).toHaveBeenCalledTimes(1);
});
