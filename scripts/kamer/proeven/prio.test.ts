// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { leesPrio } from '../bron/prio.ts';
import { maakDeelbaar } from '../deelbaar.ts';
import { bewaarVolgordes } from '../prio.ts';
import { maakProefproject } from './proefproject.ts';

const proef = maakProefproject();
const map = join(proef.project, '.huiskamer/prio');
const keuze = { rol: 'trein', volgorde: ['t2', 't1'], wensen: [], gewijzigd: '2026-12-26T10:00:00.000Z' };
afterAll(() => proef.ruimOp());

test('alleen rollen met iets nieuws worden gemeld, en een rol kan geen pad zijn', () => {
  expect(bewaarVolgordes(proef.project, [keuze, { ...keuze, rol: '../../weg' }, { rol: 'geluid' }, 5])).toEqual(['trein']);
  expect(bewaarVolgordes(proef.project, [keuze])).toEqual([]);
  expect(bewaarVolgordes(proef.project, [{ ...keuze, volgorde: ['t1'] }])).toEqual(['trein']);
  expect(readdirSync(map)).toEqual(['trein.volgorde.json']);
  expect(JSON.parse(readFileSync(join(map, 'trein.volgorde.json'), 'utf8'))).toMatchObject({ rol: 'trein', volgorde: ['t1'] });
});

test('lijstjes van agents komen mee, zonder kapotte of te gevoelige regels', async () => {
  const taken = [
    { id: 't1', tekst: 'Deuren die opengaan', stand: 'bezig' },
    { id: 't2', tekst: 'Kijk in /home/iemand/map', stand: 'open' },
    { id: 't3', tekst: 'Zonder stand' },
  ];
  proef.schrijfHoofd('.huiskamer/prio/trein.json', JSON.stringify({ rol: 'trein', taken }));
  proef.schrijfHoofd('.huiskamer/prio/geluid.json', '{half');
  proef.handeling('Read', { file_path: `${proef.werkmap}/src/main.tsx` });
  expect(leesPrio(proef.project, ['Trein'])).toMatchObject([{ rol: 'Trein', taken: [{ id: 't1' }, { id: 't2' }] }]);
  expect(maakDeelbaar(await proef.kamer().verzamel()).prio).toEqual([{ rol: 'Trein', taken: [taken[0]] }]);
});
