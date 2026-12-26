import { expect, test } from 'vitest';
import { onderdeel } from './onderdelen';
import { BOVENSOORTEN, GEREEDSCHAP, HAARSOORTEN, HOEDEN, JASSOORTEN, ONDERSOORTEN, SCHOENSOORTEN } from './uiterlijk';

const namen = [
  'huid',
  'benen',
  'spullen',
  'rugzak',
  'schoudertas',
  'sjaal',
  'midden',
  'verweg',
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
