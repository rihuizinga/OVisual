import { expect, test } from 'vitest';
import { kiesOnderdelen, maakMasker, onderdeel } from './onderdelen';
import { BOVENSOORTEN, GEREEDSCHAP, HAARSOORTEN, HOEDEN, JASSOORTEN, ONDERSOORTEN, SCHOENSOORTEN, STANDAARD } from './uiterlijk';
import { DEEL } from './vorm/stof';

const namen = [
  'huid',
  'benen',
  'spullen',
  'rugzak',
  'schoudertas',
  'draagtas',
  'heuptas',
  'sjaal',
  'midden',
  'verweg',
  'das:stropdas',
  'das:sjaaltje',
  'das:naamkaartje',
  'baard:snor',
  'baard:kort',
  'baard:vol',
  ...BOVENSOORTEN.map((s) => `boven:${s}`),
  ...ONDERSOORTEN.map((s) => `onder:${s}`),
  ...SCHOENSOORTEN.map((s) => `schoen:${s}`),
  ...HAARSOORTEN.filter((s) => s !== 'kaal').map((s) => `haar:${s}`),
  ...JASSOORTEN.filter((s) => s !== 'geen').map((s) => `jas:${s}`),
  ...GEREEDSCHAP.filter((s) => s !== 'geen').map((s) => `gereedschap:${s}`),
  ...HOEDEN.filter((s) => s !== 'geen').map((s) => `hoed:${s}`),
];
const driehoeken = (naam: string) => onderdeel(naam).index!.count / 3;

test('elk onderdeel heeft alleen geldige getallen en gewichten die samen één zijn', () => {
  for (const naam of namen) {
    const { position, normal, gewicht } = onderdeel(naam).attributes;
    const fout = [...position!.array, ...normal!.array].findIndex((n) => !Number.isFinite(n));
    expect(fout, naam).toBe(-1);
    for (let i = 0; i < gewicht!.count; i++) {
      const som = gewicht!.getX(i) + gewicht!.getY(i) + gewicht!.getZ(i) + gewicht!.getW(i);
      if (Math.abs(som - 1) > 0.01) throw new Error(`${naam}: gewicht ${som} bij hoek ${i}`);
    }
  }
}, 60_000);

test('vormen blijven licht genoeg voor een volle hal', () => {
  expect(driehoeken('midden')).toBeLessThan(2600);
  expect(driehoeken('verweg')).toBeLessThan(520);
  // Van een paar meter: hoogstens een derde van de volle vorm, met dezelfde hoeken.
  for (const naam of namen.filter((n) => driehoeken(n) > 2000 && !/midden|verweg|spullen/.test(n))) {
    const { grof } = onderdeel(naam).userData as { grof: Uint32Array };
    expect(grof.length / 3 / driehoeken(naam), naam).toBeLessThan(0.34);
  }
}, 60_000);

test('twee knotjes verdwijnen onder een hoed in één knot', () => {
  const mens = structuredClone(STANDAARD);
  mens.haar.soort = 'dubbeleknot';
  expect(kiesOnderdelen(mens)).toContain('haar:dubbeleknot');
  mens.accessoires.hoed.soort = 'muts';
  expect(kiesOnderdelen(mens)).toContain('haar:knot');
  expect(kiesOnderdelen(mens)).not.toContain('haar:dubbeleknot');
});

test('uit een bodywarmer komen de mouwen van de trui, uit een regenjas niet', () => {
  const mouw = (soort: 'bodywarmer' | 'regenjas') =>
    maakMasker({ ...STANDAARD, kleding: { ...STANDAARD.kleding, jas: { soort, kleur: '#123456' } } }) & (1 << DEEL.mouw);
  expect(mouw('bodywarmer')).not.toBe(0);
  expect(mouw('regenjas')).toBe(0);
});

test('een jas met minder driehoeken houdt een hele zoom, zonder rafels', () => {
  const jassen = ['jack', 'winterjas', 'mantel', 'blazer', 'uniform', 'regenjas', 'bodywarmer', 'hesje', 'dienstvest', 'vest'];
  for (const naam of [...jassen.map((j) => `jas:${j}`), 'boven:trui', 'boven:hoodie']) {
    const vorm = onderdeel(naam);
    const plek = vorm.attributes.position!;
    const { grof } = vorm.userData as { grof: Uint32Array };
    // Hoe breed de stof is op de laatste centimeter, aan de buitenkant.
    const zoom = (hoeken: Iterable<number>) => {
      const lijst = [...hoeken];
      const laag = lijst.reduce((min, i) => Math.min(min, plek.getY(i)), 9);
      return lijst.reduce((max, i) => (plek.getY(i) < laag + 0.01 ? Math.max(max, Math.abs(plek.getX(i))) : max), 0);
    };
    expect(Math.abs(zoom(grof) - zoom(vorm.index!.array)), naam).toBeLessThan(0.0015);
  }
}, 60_000);
