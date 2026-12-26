// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { leesPrio } from '../bron/prio.ts';
import { maakDeelbaar } from '../deelbaar.ts';
import { bewaarVolgordes } from '../prio.ts';
import { leesWensen } from '../bron/overzicht.ts';
import { keur } from '../logica/keuring.ts';
import { maakVers, voegSamen } from '../logica/vers.ts';
import { overzichtBlok, wensenBlok } from '../scherm/overzicht.ts';
import { maakProefproject, minuten } from './proefproject.ts';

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

test('het overzicht van de scrummaster komt mee met de tijd van het bestand, zonder gevoelige regels', async () => {
  proef.schrijfHoofd('.huiskamer/stand.md', '# Vandaag\n\n- **Delft** krijgt winkels\n- Zie /home/iemand/map\n');
  proef.handeling('Read', { file_path: `${proef.werkmap}/src/main.tsx` });
  const { overzicht } = maakDeelbaar(await proef.kamer().verzamel());
  expect(overzicht?.regels).toEqual(['# Vandaag', '- Delft krijgt winkels']);
  const nu = Date.now() + 1000;
  expect(overzichtBlok(overzicht, nu, nu)).toMatch(/<h3>Vandaag<\/h3><p class="punt">Delft krijgt winkels<\/p>[\s\S]*Bijgewerkt op/);
  expect(overzichtBlok(overzicht, nu - 3_600_000, nu)).toBe('');
  expect(overzichtBlok({ tijd: minuten(1), regels: ['<img src=x>'] }, nu, nu)).not.toContain('<img');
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

test('wat de eigenaar vroeg komt mee tot op de pagina, met een eerlijke stand', async () => {
  const wensen = [
    { id: 'orgel', tekst: 'Draaiorgel op de Markt', stand: 'gepland', rollen: ['Bouwmeester', 'Geluid'] },
    { id: 'deur', tekst: 'Draaideuren', stand: 'bezig', rollen: ['Station'], uitleg: '<b>half</b>' },
    { id: 'pad', tekst: 'Zie /home/iemand/map', stand: 'bezig', rollen: [] },
    { id: 'raar', tekst: 'Bijna online', stand: 'bijna', rollen: [] },
  ];
  expect(leesWensen(proef.project)).toBeUndefined();
  proef.schrijfHoofd('.huiskamer/wensen.json', JSON.stringify({ wensen }));
  proef.handeling('Read', { file_path: `${proef.werkmap}/src/main.tsx` });
  const stand = maakDeelbaar(await proef.kamer().verzamel());
  const vers = keur(maakVers(stand), Date.now())!;
  const lijst = voegSamen({ ...stand, gemaakt: minuten(9), wensen: undefined }, vers).wensen!;
  expect(lijst.wensen.map(({ id }) => id)).toEqual(['orgel', 'deur']);
  const nu = Date.now() + 1000;
  const blok = wensenBlok(lijst, nu, nu);
  expect(blok).toMatch(/Draaideuren[\s\S]*Bezig[\s\S]*Draaiorgel[\s\S]*Gepland[\s\S]*Bas · Bouwmeester en Guus · Geluid/);
  expect(blok).not.toMatch(/<b>half|website/);
  expect(wensenBlok(lijst, nu, nu, 'Station')).not.toContain('Draaiorgel');
  expect(wensenBlok(lijst, nu, nu, 'Trein')).toBe('');
});
