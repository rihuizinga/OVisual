import * as THREE from 'three';
import { describe, expect, test, vi } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { maakTerugprojectie } from '../../spoor/wereld';
import { maakBuitengrond } from './buitengrond';
import { leesKaart, type Kaartstuk } from './kaart/leesKaart';
import { maakOndergrond } from './ondergrond';
import { maakStraatrekenaar } from './rekenaar';

const DELFT = { lat: 52.0067, lng: 4.3564 };

function stuk(deel: Partial<Kaartstuk>, x: number, breed: number, z = 0): Kaartstuk {
  const terug = maakTerugprojectie(DELFT);
  const rand = ([[x, z], [x + breed, z], [x + breed, z + 20], [x, z + 20], [x, z]] as const).map((punt) => {
    const { lat, lng } = terug(punt);
    return [lat, lng] as const;
  });
  return { functie: null, oppervlak: null, hoogte: 0, randen: [rand], ...deel };
}

const STOEP = stuk({ functie: 'voetpad', oppervlak: 'tegels' }, 0, 5);
const WEG = stuk({ functie: 'rijbaan lokale weg', oppervlak: 'asfalt' }, 5, 5);
const GRACHT = stuk({ laag: 'water' }, 10, 20);

describe('de kaart lezen', () => {
  test('kiest vloer en hoogte, en laat tunnels en viaducten weg', () => {
    const brug = stuk({ functie: 'voetpad', oppervlak: 'asfalt', hoogte: 1 }, 15, 3);
    const viaduct = stuk({ functie: 'voetpad', hoogte: 1 }, 100, 5);
    const tunnel = stuk({ functie: 'spoorbaan', hoogte: -1 }, 0, 5);
    const delen = leesKaart([STOEP, WEG, GRACHT, brug, viaduct, tunnel], DELFT);
    expect(delen.map(({ soort, peil, brug: over }) => [soort, peil, over])).toEqual([
      ['stoeptegel', 'hoog', undefined], ['asfalt', 'laag', undefined], ['water', 'water', undefined], ['asfalt', 'hoog', true],
    ]);
    expect(delen[0]!.ringen[0]).toHaveLength(4);
  });

  test('een grof woord van de kaart is geen precies materiaal', () => {
    const groen = stuk({ laag: 'begroeid', oppervlak: 'groenvoorziening' }, 0, 10);
    const fietspad = stuk({ functie: 'fietspad', oppervlak: 'gesloten verharding' }, 0, 10);
    expect(leesKaart([groen, fietspad], DELFT).map(({ soort }) => soort)).toEqual(['gras', 'fietspad']);
  });
});

test('een afdak is geen grond, en in een droge greppel staat geen water', () => {
  const afdak = stuk({ laag: 'pand', functie: 'overkapping' }, 0, 5);
  const greppel = stuk({ laag: 'water', functie: 'greppel, droge sloot' }, 5, 5);
  expect(leesKaart([afdak, greppel], DELFT).map(({ soort }) => soort)).toEqual(['gras']);
});

describe('grond rond een wandelaar', () => {
  const maak = () => {
    const grond = { foto: new THREE.Texture(), cirkel: { value: new THREE.Vector3() }, zetCirkel: vi.fn() };
    const vraagBeeld = vi.fn();
    return { grond, vraagBeeld, straat: maakBuitengrond({ grond, midden: DELFT, kaart: [STOEP, WEG, GRACHT], openingen: [], vraagBeeld }) };
  };

  test('schuift pas mee als je echt verder bent, en houdt zijn vlakken', async () => {
    const { grond, straat } = maak();
    await straat.klaar;
    const vlakkenNu = () => {
      const vlakken: THREE.Object3D[] = [];
      straat.groep.traverse((vlak) => vlakken.push(vlak));
      return vlakken;
    };
    const vlakken = vlakkenNu();
    straat.volg([10, 0]);
    expect(grond.zetCirkel).toHaveBeenCalledTimes(1);
    straat.volg([30, 0]);
    expect(grond.zetCirkel).toHaveBeenLastCalledWith(30, 0, expect.any(Number));
    expect(vlakkenNu()).toEqual(vlakken);
  });

  test('de rijbaan ligt lager dan de stoep, water telt niet als vloer', () => {
    const { straat } = maak();
    expect([straat.hoogteOp(2, 5), straat.hoogteOp(7, 5), straat.hoogteOp(20, 5), straat.hoogteOp(-50, 5)]).toEqual([0, -0.08, 0, 0]);
  });

  test('na opruimen ligt de luchtfoto er weer helemaal', () => {
    const { grond, straat } = maak();
    straat.opruimen();
    expect(grond.zetCirkel).toHaveBeenLastCalledWith(0, 0, 0);
    expect(straat.groep.children).toHaveLength(0);
  });
});

test('valt het rekenen op de achtergrond om, dan komt de straat toch', async () => {
  const werker = { postMessage: vi.fn(), terminate: vi.fn(), onmessage: null, onerror: null } as unknown as Worker;
  const bijStraat = vi.fn();
  const delen = leesKaart([STOEP, WEG], DELFT);
  const rekenaar = maakStraatrekenaar({ delen, openingen: [], straal: 100 }, null, bijStraat, () => werker);
  rekenaar.legRond([0, 0]);
  await vi.waitFor(() => expect(werker.postMessage).toHaveBeenCalledTimes(2));
  werker.onerror!({} as ErrorEvent);
  expect(bijStraat).toHaveBeenCalledOnce();
});

test('de foto ligt onder het water als dat er is, en anders vlak onder de straat', () => {
  const hoogte = (kaart: Kaartstuk[]) => {
    const grond = { foto: new THREE.Texture(), cirkel: { value: new THREE.Vector3() }, zetCirkel: vi.fn() };
    return maakBuitengrond({ grond, midden: DELFT, kaart, openingen: [], vraagBeeld: vi.fn() }).groep.children[0]!.position.y;
  };
  expect(hoogte([WEG, GRACHT])).toBeLessThan(-1.1);
  expect(hoogte([WEG])).toBeCloseTo(-0.13, 6);
});

test('een diepe gracht trekt de foto niet mee omlaag, anders ligt hij dwars door de fietsenstalling van Delft', () => {
  const vak = (x: number): Punt[] => [[x, 0], [x + 20, 0], [x + 20, 40], [x, 40]];
  const water = { soort: 'water', peil: 'water' } as const;
  const delen = [{ ...water, ringen: [vak(10)] }, { ...water, ringen: [vak(100)], diepte: 2.25 }];
  const grond = { foto: new THREE.Texture(), cirkel: { value: new THREE.Vector3() }, zetCirkel: () => {} };
  const straat = maakBuitengrond({ grond, midden: DELFT, kaart: { delen }, openingen: [], vraagBeeld: () => {} });
  const foto = straat.groep.children[0] as THREE.Mesh;
  expect(foto.position.y).toBeCloseTo(-1.65);
  foto.updateMatrixWorld();
  const omlaag = new THREE.Vector3(0, -1, 0);
  const raakt = (x: number) => new THREE.Raycaster(new THREE.Vector3(x, 5, 20), omlaag).intersectObject(foto).length > 0;
  expect(raakt(50)).toBe(true);
  // Boven het diepe water zou hij het water bedekken.
  expect(raakt(110)).toBe(false);
  straat.opruimen();
});

test('de ondergrond is open waar je naar beneden kunt, ook als twee openingen over elkaar liggen', () => {
  const trap: Punt[] = [[2, 2], [8, 2], [8, 12], [2, 12]];
  // De eigen vloer van het station ligt om de trap heen en is niet bol.
  const vloer: Punt[] = [[0, 0], [30, 0], [30, 10], [12, 10], [12, 30], [0, 30]];
  const vlak = maakOndergrond(new THREE.Texture(), -1.6, [trap, vloer, [[100, 100], [110, 100], [110, 130], [100, 130]]], 420);
  const straal = new THREE.Raycaster();
  vlak.updateMatrixWorld();
  const geraakt = (x: number, z: number) => {
    straal.set(new THREE.Vector3(x, 50, z), new THREE.Vector3(0, -1, 0));
    return straal.intersectObject(vlak).length;
  };
  // Van boven gezien, dus het vlak kijkt ook echt omhoog.
  expect([geraakt(5, 5), geraakt(20, 5), geraakt(5, 25), geraakt(105, 115)]).toEqual([0, 0, 0, 0]);
  expect([geraakt(20.3, 17.1), geraakt(-5.7, 5.2), geraakt(105.3, 141.9), geraakt(400, -390)]).toEqual([1, 1, 1, 1]);
});
