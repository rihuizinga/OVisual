import { expect, test } from 'vitest';
import { metEchteLagen, naarLagenkaart } from './lagen.ts';
import { maakLijnstukken, type Padrij } from './looppaden.ts';
import { maakPaden } from './paden.ts';
import { bepaalVerdiepingen } from './verdiepingen.ts';
import { maakProjectie } from '../../src/lib/3d/spoor/wereld.ts';

/** Twee perrons van west naar oost, elk 22 meter breed, met een spoor ertussen. */
const perron = (lat: number): [number, number][] => {
  const [onder, boven] = [lat - 0.0001, lat + 0.0001];
  return [[onder, 4.998], [onder, 5.002], [boven, 5.002], [boven, 4.998]];
};
const station = { lat: 52, lng: 5 };
const perrons = [perron(52), perron(52.0004)];
const spoor = [{ lat: 52.0002, lng: 4.99 }, { lat: 52.0002, lng: 5.01 }];

function paden(rijen: Padrij[], perronniveau: number) {
  const bron = { station, perrons, treinsporen: [spoor], perronniveau };
  const naar = maakProjectie(station);
  const net = bepaalVerdiepingen(maakLijnstukken(rijen), perronniveau < 0 ? [] : [spoor], perrons, perronniveau);
  return maakPaden(metEchteLagen(net, naar, naarLagenkaart(bron, naar)), bron);
}
const niveaus = (pad: ReturnType<typeof paden>[number]) => pad.punten.map(([, , niveau]) => niveau);

/** Straat, tunnel onder beide perrons door, en vanaf elk perron een trap in twee delen naar de tunnel. */
const tunnel: Padrij[] = [
  [0, null, [51.9985, 5, 51.9993, 5], [[1, 0], [2, 1]]],
  [0, -1, [51.9993, 5, 52, 5, 52.0004, 5], [[2, 0], [3, 0.636], [4, 1]]],
  [1, null, [52, 5, 52, 5.0001], [[3, 0], [5, 1]]],
  [1, null, [52, 5.0001, 52, 5.0002], [[5, 0], [6, 1]]],
  [1, null, [52.0004, 5, 52.0004, 5.0002], [[4, 0], [7, 1]]],
];

test('een tunnel onder hoge perrons ligt gelijk met de straat als niets elkaar kruist', () => {
  const uit = paden(tunnel, 1);
  expect(uit.filter(({ soort }) => soort === 'pad').flatMap(niveaus).every((niveau) => niveau === 0)).toBe(true);
  expect(uit.filter(({ soort }) => soort === 'trap')).toHaveLength(2);
});

test('een bordes halverwege de trap ligt tussen perron en tunnel in', () => {
  const trap = paden(tunnel, 1).find(({ soort, punten }) => soort === 'trap' && Math.abs(punten[0]![0] - 52) < 1e-5)!;
  expect(niveaus(trap).sort()).toEqual([0, 1]);
});

test('een tunnel onder perrons op straathoogte krijgt een helling die voor het spoor klaar is', () => {
  const punten = paden(tunnel, 0).filter(({ soort }) => soort === 'pad').flatMap(({ punten: lijst }) => lijst);
  expect(punten.some(([, , niveau]) => niveau > -1 && niveau < 0)).toBe(true);
  expect(punten.some(([, , niveau]) => niveau === 0)).toBe(true);
  expect(punten.filter(([lat]) => lat > 52.0001).every(([, , niveau]) => niveau === -1)).toBe(true);
});

test('paden die aansluiten delen exact hetzelfde punt', () => {
  const uit = paden(tunnel, 1);
  const punten = new Set(uit.filter(({ soort }) => soort === 'pad').flatMap(({ punten: lijst }) => lijst.map(String)));
  for (const trap of uit.filter(({ soort }) => soort === 'trap')) {
    expect([trap.punten[0]!, trap.punten.at(-1)!].some((punt) => punten.has(String(punt)))).toBe(true);
  }
});

test('een trap die nergens op uitkomt blijft weg', () => {
  expect(paden([[1, null, [52, 5, 52, 5.0002], [[1, 0], [2, 1]]]], 0)).toEqual([]);
});

test('alleen een verdieping die op de kaart staat maakt een lift', () => {
  const rijen = (niveau: number | null): Padrij[] => [
    [0, -1, [51.9993, 5, 52, 5, 52.0004, 5], [[2, 0], [3, 0.636], [4, 1]]],
    [0, niveau, [52, 5, 52, 5.0001], [[3, 0], [5, 1]]],
  ];
  const liften = (niveau: number | null) => paden(rijen(niveau), 0).filter(({ soort }) => soort === 'lift');
  expect(liften(0).map(niveaus)).toEqual([[-1, 0]]);
  expect(liften(null)).toEqual([]);
});
