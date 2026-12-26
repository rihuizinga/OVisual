import * as THREE from 'three';
import { beforeEach, expect, test, vi } from 'vitest';
import { maakBuitengrond } from '../../omgeving/straat';
import type { Grondlaag } from './grondlaag';
import { maakStratenlegger } from './straten';

const zet = vi.fn(() => []);
vi.mock('../../omgeving/straat', async (echt) => ({
  ...(await echt<object>()),
  maakBuitengrond: vi.fn(() => ({
    groep: new THREE.Group(), opruimen: () => {}, volg: () => {}, spullen: { zet, zetLampen: () => {}, ververs: () => {} },
  })),
}));

const plek = (lat: number) => ({ midden: { lat, lng: 4.3 }, gaten: [], vervangt: [] });
const grondVan = ({ midden }: ReturnType<typeof plek>) =>
  ({ midden, groep: new THREE.Group(), dichtbij: { fotoKlaar: Promise.resolve() }, bijOpruimen: () => {} }) as unknown as Grondlaag;
const [delft, schiedam] = [plek(52), plek(51.9)];
const kaart = { wegdelen: [], terrein: [] };
const spullen = {} as Parameters<ReturnType<typeof maakStratenlegger>['zetSpullen']>[1];

beforeEach(() => void vi.clearAllMocks());

test('een ander station krijgt niet de straten van het vorige, en daarna gewoon die van zichzelf', () => {
  const straten = maakStratenlegger(() => {});
  const [hier, daar] = [grondVan(delft), grondVan(schiedam)];
  straten.zetKaart(kaart, delft.midden);
  straten.leg(hier, delft);
  straten.zetSpullen(hier, spullen, () => {}, delft.midden);
  expect(maakBuitengrond).toHaveBeenCalledTimes(1);

  // Onderweg in de trein wordt Schiedam klaargezet: nog zonder straten.
  straten.metStraten({ grond: daar }, schiedam);
  expect(maakBuitengrond).toHaveBeenCalledTimes(1);

  straten.zetKaart(kaart, schiedam.midden);
  straten.leg(daar, schiedam);
  expect(maakBuitengrond).toHaveBeenCalledTimes(2);
  // De bomen van Delft komen niet mee.
  expect(zet).toHaveBeenCalledTimes(1);
});

test('vlieg je weg en kom je terug, dan liggen straten en bomen er weer', () => {
  const straten = maakStratenlegger(() => {});
  straten.zetKaart(kaart, delft.midden);
  straten.zetSpullen(grondVan(delft), spullen, () => {}, delft.midden);
  straten.metStraten({ grond: grondVan(delft) }, delft);
  expect(maakBuitengrond).toHaveBeenCalledTimes(1);
  expect(zet).toHaveBeenCalledTimes(1);
});
