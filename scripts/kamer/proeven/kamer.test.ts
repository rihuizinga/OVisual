// @vitest-environment node
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { rolEnTaak } from '../bron/logboeken.ts';
import { bestandenOnder, TEKST } from '../bron/werkmap.ts';
import { leesToetsen } from '../kwaliteit/controle.ts';
import { heeftBureau, rommelOp, werkstanden } from '../logica/status.ts';
import { maakIndeling, type Plek } from '../logica/indeling.ts';
import { bureaurollen } from '../tekening/kamer.ts';
import { ROLLEN } from '../tekening/ploeg/bekenden.ts';
import { naambord, uiterlijkVan } from '../tekening/rollen.ts';
import { tekenKamer } from '../tekening/teken.ts';
import { ONBEKEND, type Stand } from '../typen.ts';
import { LANGE_REGEL, maakProefproject, minuten, TREIN } from './proefproject.ts';

const BAK = 'src/lib/3d/trein/bak.ts';
let proef: ReturnType<typeof maakProefproject>;
let kamer: ReturnType<typeof proef.kamer>;

beforeEach(() => {
  proef = maakProefproject();
  kamer = proef.kamer();
});
afterEach(() => proef.ruimOp());

const nu = (stand: Stand) => werkstanden(stand, Date.now(), true).find(({ rol }) => rol === 'Geluid');
const rommel = (stand: Stand, moment = Date.now()) => rommelOp(stand, moment).filter(({ soort }) => soort === 'regel');

test('een agent die bezig is, zit zichtbaar aan het werk in de kamer', async () => {
  proef.handeling('Edit', { file_path: `${proef.werkmap}/${BAK}`, new_string: 'geheime inhoud' });
  const stand = await kamer.verzamel();
  expect(nu(stand)).toMatchObject({ houding: 'typt', zin: 'Schrijft code', bord: 'Aan het werk', bestanden: [BAK] });
  expect(tekenKamer(stand)).toContain('data-agent="Geluid"');
  expect(JSON.stringify(stand)).not.toContain('geheime inhoud');
});

test('een veranderd bestand hoort bij het goede laatje en bij wie het veranderde', async () => {
  proef.handeling('Read', { file_path: `${proef.werkmap}/${BAK}` });
  proef.schrijf('src/lib/3d/trein/deur.ts', 'export const deur = 1;\n');
  const stand = await kamer.verzamel();
  expect(stand.laatjes.find(({ boeken }) => boeken.some(({ pad }) => pad === BAK))?.naam).toBe('Treinen');
  expect(stand.taken[0]!.wijzigingen).toMatchObject([{ pad: 'src/lib/3d/trein/deur.ts', soort: 'nieuw', regels: 1, bewaard: false }]);
  expect(stand.gebeurtenissen).toContainEqual(expect.objectContaining({ soort: 'bestand', rol: 'Geluid', agent: TREIN }));
});

test('rommel van een agent ligt bij die agent en verdwijnt pas na een nieuwe meting', async () => {
  proef.handeling('Write', { file_path: `${proef.werkmap}/${BAK}` });
  proef.schrijf(BAK, LANGE_REGEL);
  expect(rommel(await kamer.verzamel())).toMatchObject([{ rol: 'Geluid', bestand: BAK, regel: 1 }]);
  proef.schrijf(BAK, 'export const bak = 2;\n');
  const tussen = Date.now();
  await new Promise((klaar) => setTimeout(klaar, 5));
  const later = await kamer.verzamel();
  expect(rommel(later)).toEqual([]);
  expect(rommel(later, tussen)).toHaveLength(1);
  expect(later.problemen.find(({ soort }) => soort === 'regel')?.opgelostOp).toBeTruthy();
});

test('van rommel in de hoofdversie is bekend welke commit het was, maar niet welke agent', async () => {
  proef.schrijfHoofd('src/lib/lang.ts', LANGE_REGEL);
  proef.git(proef.project, 'add', '-A');
  proef.git(proef.project, 'commit', '-qm', 'Lange regel');
  const [probleem] = rommel(await kamer.verzamel());
  expect(probleem).toMatchObject({ rol: ONBEKEND, bestand: 'src/lib/lang.ts' });
  expect(probleem!.commit).toMatch(/^[0-9a-f]{7,8}$/);
});

test('een mislukte test is te zien als kapotte lamp', async () => {
  const verslag = {
    testResults: [
      {
        name: `${proef.project}/src/a.test.ts`,
        assertionResults: [{ status: 'failed', fullName: 'de deur gaat open' }],
      },
    ],
  };
  const versie = String(proef.git(proef.project, 'rev-parse', '--short', 'HEAD')).trim();
  const controle = { tijd: minuten(1), versie, typefouten: 0, lintfouten: 0, toetsen: { geslaagd: 3, mislukt: 1 } };
  kamer.geheugen.bewaar('controle', { controle, vondsten: leesToetsen(verslag as never, proef.project) });
  const stand = await kamer.verzamel();
  expect(stand.problemen.filter(({ soort }) => soort === 'toets')).toMatchObject([{ titel: 'Test mislukt: de deur gaat open' }]);
  expect(tekenKamer(stand)).toContain('lamp kapot');

  // Is er daarna iets veranderd in de hoofdversie, dan zegt die oude uitslag niets meer. Opgelost is het ook niet bewezen.
  proef.git(proef.project, 'commit', '-q', '--allow-empty', '-m', 'Verder');
  const later = await kamer.verzamel();
  expect(later).toMatchObject({ controle: null, github: null });
  expect(later.problemen.filter(({ soort }) => soort === 'toets')).toEqual([]);
  expect(tekenKamer(later)).toContain('Hoofdversie: geen verse controle');
});

test('na een mislukte controle is de agent in reparatie', async () => {
  proef.handeling('Bash', { command: 'npx vitest run' }, minuten(2), ' Tests  2 failed | 5 passed (7)');
  proef.handeling('Edit', { file_path: `${proef.werkmap}/${BAK}` });
  expect(nu(await kamer.verzamel())).toMatchObject({ bord: 'Aan het werk', zin: 'Herstelt een fout' });
});

test('een afgeronde taak staat op het bord, en is vertrokken na het samenvoegen', async () => {
  proef.handeling('Edit', { file_path: `${proef.werkmap}/${BAK}` });
  proef.schrijf(BAK, 'export const bak = 3;\n');
  proef.git(proef.werkmap, 'commit', '-qam', 'Deuren');
  proef.klaar();
  expect(nu(await kamer.verzamel())?.bord).toBe('Klaar');
  proef.git(proef.project, 'merge', '-q', 'trein');
  expect(nu(await kamer.verzamel())?.zin).toBe('Klaar en overgenomen');
});

test('wie na het inleveren opnieuw begint, werkt weer gewoon', async () => {
  proef.handeling('SubagentHandback', { message: 'af' }, minuten(4));
  expect(nu(await kamer.verzamel())?.bord).toBe('Klaar');
  proef.klaar();
  proef.handeling('Edit', { file_path: `${proef.werkmap}/${BAK}` });
  const stand = await kamer.verzamel();
  expect(nu(stand)).toMatchObject({ bord: 'Aan het werk', houding: 'typt' });
  expect(werkstanden(stand, Date.now() - 2 * 60_000, false).find(({ rol }) => rol === 'Geluid')?.houding).toBe('koffie');
});

test('een groot team past, met voor ieder een eigen bureau en een eigen uiterlijk', () => {
  const rollen = Object.keys(ROLLEN).filter(heeftBureau);
  expect(new Set(rollen.map((rol) => uiterlijkVan(rol).naam)).size).toBe(rollen.length);
  expect(new Set(rollen.map((rol) => uiterlijkVan(rol).kleur)).size).toBe(rollen.length);
  for (const vorm of ['staand', 'liggend'] as const) {
    const { bureaus, bureaubreedte, breedte, hoogte } = maakIndeling(vorm, rollen, 30);
    const plekken = Object.values(bureaus);
    expect(new Set(plekken.map(({ x, y }) => `${x},${y}`)).size).toBe(rollen.length);
    for (const { x, y } of plekken) expect(x + bureaubreedte / 2 <= breedte && x >= bureaubreedte / 2 && y < hoogte).toBe(true);
  }
});

test('een onbekende rol krijgt vanzelf een naam, uiterlijk en bureau', () => {
  const eerste = uiterlijkVan('Weer');
  expect(eerste).toEqual(uiterlijkVan('Weer'));
  expect(eerste.naam).not.toBe('Weer');
  expect(new Set(['Weer', 'Vertaling', 'Snelheid', 'Kaarten'].map((rol) => JSON.stringify(uiterlijkVan(rol)))).size).toBe(4);
  const taken = ['Weer', 'Koerier', 'Hulpje'].map((rol) => ({ rol, begonnen: '2026-12-26T10:00:00.000Z' }));
  expect(bureaurollen({ taken } as Stand)).toEqual(['Weer']);
});

test('wie opruimt krijgt vanzelf een eigen figuur met bezem en een eigen bureau', () => {
  const rol = 'Schoonmaak';
  const stand = { taken: [{ rol, begonnen: minuten(5) }] } as unknown as Stand;
  expect(uiterlijkVan(rol)).toMatchObject({ naam: 'Saar', gereedschap: 'bezem' });
  expect(rolEnTaak('Schoonmaak Agent: kringen uit elkaar halen').rol).toBe(rol);
  expect(maakIndeling('staand', bureaurollen(stand), 5).bureaus[rol]).toBeDefined();
});

test('keurmeesters zitten samen aan de keurtafel, en de scrummaster staat bij het bord', () => {
  const keurders = ['Code Keurmeester', 'UX Keurmeester', 'Art Keurmeester', 'QA'];
  for (const vorm of ['staand', 'liggend'] as const) {
    const { bureaus, bureaubreedte, breedte, hoogte } = maakIndeling(vorm, ['Geluid', ...keurders, 'Scrummaster', 'Station'], 32);
    const [bouw, keur] = [['Geluid', 'Station'], keurders].map((rollen) => rollen.map((rol) => bureaus[rol]!)) as [Plek[], Plek[]];
    expect(Math.min(...keur.map(({ y }) => y))).toBeGreaterThan(Math.max(...bouw.map(({ y }) => y)));
    expect(bureaus.Scrummaster!.y).toBeLessThan(Math.min(...bouw.map(({ y }) => y)));
    for (const { x, y } of keur) expect(x + bureaubreedte / 2 <= breedte && y < hoogte).toBe(true);
  }
  expect(rolEnTaak('Code Keurmeester: onafhankelijke controle')).toEqual({ rol: 'Code Keurmeester', taak: 'onafhankelijke controle' });
  expect(naambord('Code Keurmeester')).toBe('Cato · Keurt code');
  expect(new Set([...keurders, 'Geluid Keurmeester'].map((rol) => uiterlijkVan(rol).naam)).size).toBe(5);
  expect(uiterlijkVan('Geluid Keurmeester').extra).toBe('jas');
});

test('drie minuten nadenken of een lange opdracht is geen stilte', async () => {
  proef.handeling('Read', { file_path: `${proef.werkmap}/${BAK}` }, minuten(3));
  const stand = await kamer.verzamel();
  expect(nu(stand)).toMatchObject({ bord: 'Aan het werk', houding: 'leest' });
  const loopt = structuredClone(stand);
  const lezen = loopt.gebeurtenissen.find(({ soort }) => soort === 'leest')!;
  Object.assign(lezen, { status: 'loopt', tijd: minuten(20) });
  loopt.taken.forEach((taak) => (taak.begonnen = minuten(21)));
  expect(nu({ ...loopt, gebeurtenissen: [lezen] })?.houding).toBe('leest');
});

test('de koerier loopt binnen als er net nieuws bezorgd is, en staat anders bij de deur', () => {
  const taak = {
    id: 'k',
    rol: 'Koerier',
    begonnen: minuten(9),
    laatsteTeken: minuten(1),
    klaar: false,
    eigenCommits: 0,
    wijzigingen: [],
  };
  const bezorgd = (min: number) => ({
    agent: 'k',
    rol: 'Koerier',
    soort: 'bewaart',
    tijd: minuten(min),
    bestanden: [],
    status: 'gelukt',
  });
  const houding = (min: number) =>
    werkstanden({ taken: [taak], gebeurtenissen: [bezorgd(min)], verslagen: [] } as unknown as Stand, Date.now(), true)[0]?.houding;
  expect([houding(1), houding(3)]).toEqual(['bezorgt', 'onderweg']);
});

test('wie lang niets liet horen, is onbekend en niet stiekem aan het werk', async () => {
  proef.handeling('Edit', { file_path: `${proef.werkmap}/${BAK}` }, minuten(25));
  expect(nu(await kamer.verzamel())).toMatchObject({ bord: 'Onbekend', houding: 'onbekend' });
});

test('de geschiedenis blijft bewaard als de kamer opnieuw start', async () => {
  proef.handeling('Edit', { file_path: `${proef.werkmap}/${BAK}` }, minuten(5));
  proef.schrijf(BAK, 'export const bak = 4;\n');
  await kamer.verzamel();
  proef.schrijf(BAK, 'export const bak = 1;\n');
  const opnieuw = await proef.kamer().verzamel();
  expect(opnieuw.gebeurtenissen).toContainEqual(expect.objectContaining({ soort: 'bestand', bestanden: [BAK] }));
  const ids = opnieuw.gebeurtenissen.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(opnieuw.geschiedenis.length).toBeGreaterThan(0);
});

test('niets van de huiskamer zit in de app die iedereen krijgt', () => {
  const app = [...bestandenOnder(process.cwd())].filter((pad) => /^(src\/|index\.html|public\/)/.test(pad) && TEKST.test(pad));
  expect(app.length).toBeGreaterThan(50);
  expect(app.filter((pad) => /scripts\/kamer|\.huiskamer/.test(readFileSync(pad, 'utf8')))).toEqual([]);
  expect(readFileSync('.gitignore', 'utf8')).toContain('.huiskamer');
});

test('zonder logboek verzint de kamer geen agents', async () => {
  expect((await kamer.verzamel()).taken).toEqual([]);
});
