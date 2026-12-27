import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { maakBanen } from '@/lib/3d/trein/halte/banen';
import { werkStationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import { voltooi } from '@/lib/3d/navigatie/werk';
import type { Plattegrond } from '@/services/ov/types';

/** Map met `<code>-plattegrond.json` van de server; zonder die map slaat deze proef zichzelf over. */
const map = process.env.QA_KAARTEN;
const codes = map ? readdirSync(map).flatMap((naam) => /^(\w+)-plattegrond\.json$/.exec(naam)?.[1] ?? []) : [];

/** Een doek dat niets tekent: hier tellen alleen de sporen. */
const nep: unknown = new Proxy(() => {}, {
  get: (_, naam) => {
    if (naam === 'data') return new Uint8ClampedArray(4 * 1024 * 1024);
    if (naam === Symbol.toPrimitive) return () => 0;
    return naam === 'width' ? 10 : nep;
  },
  set: () => true,
  apply: () => nep,
});

// Kent een station zijn eigen spoor niet, dan blijft elke trein daarheen eeuwig wachten zodra jij erin zit.
test.skipIf(!codes.length).each(codes.length ? codes : ['-'])('%s kent al zijn sporen', (code) => {
  HTMLCanvasElement.prototype.getContext = (() => nep) as never;
  const plattegrond = JSON.parse(readFileSync(`${map}/${code}-plattegrond.json`, 'utf8')) as Plattegrond;
  const { wereld } = voltooi(werkStationsplaats({ code, naam: code, plattegrond, voorzieningen: [] }));
  const { kent } = maakBanen(wereld, plattegrond);
  const sporen = plattegrond.nummers.filter(({ soort }) => soort === 'trein').map(({ nummer }) => nummer);
  expect(sporen.filter((spoor) => !kent(spoor))).toEqual([]);
});
