// @vitest-environment node
import { afterAll, beforeAll, expect, test } from 'vitest';
import { maakDeelbaar } from '../deelbaar.ts';
import { keur } from '../logica/keuring.ts';
import { bytes, MAX_BYTES, maakVers, type Vers, voegSamen } from '../logica/vers.ts';
import type { Gebeurtenis, Probleem, Stand } from '../typen.ts';
import { LANGE_REGEL, maakProefproject, TREIN } from './proefproject.ts';

const BAK = 'src/lib/3d/trein/bak.ts';
const proef = maakProefproject();
let eerst: Stand;
let later: Stand;

beforeAll(async () => {
  const kamer = proef.kamer();
  proef.handeling('Edit', { file_path: `${proef.werkmap}/${BAK}` });
  proef.schrijf(BAK, LANGE_REGEL);
  eerst = maakDeelbaar(await kamer.verzamel('momentopname'));
  proef.handeling('Bash', { command: 'cat /home/iemand/.env', description: 'geheim' });
  proef.schrijf(BAK, 'export const bak = 5;\n');
  proef.schrijf('src/lib/3d/trein/nieuw.ts', 'export const nieuw = 1;\n');
  await new Promise((klaar) => setTimeout(klaar, 5));
  later = maakDeelbaar(await kamer.verzamel('momentopname'));
});
afterAll(() => proef.ruimOp());

const open = ({ problemen }: Stand) => problemen.filter(({ opgelostOp, soort }) => !opgelostOp && soort === 'regel');
/** Zo komt het ook uit de database: door JSON heen en bevroren. */
const uitDatabase = (vers: Vers) => Object.freeze(JSON.parse(JSON.stringify(vers)) as Vers);

test('nieuws komt bij wat de pagina al had, zonder iets dubbel te tonen', () => {
  const vers = keur(uitDatabase(maakVers(later)), Date.now())!;
  const samen = voegSamen(eerst, vers);
  const ids = samen.gebeurtenissen.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toEqual(expect.arrayContaining(eerst.gebeurtenissen.map(({ id }) => id)));
  expect(ids.length).toBeGreaterThan(eerst.gebeurtenissen.length);
  expect(voegSamen(samen, vers)).toBe(samen);
});

test('opgeloste rommel verdwijnt, maar blijft bij terugkijken te zien', () => {
  expect(open(eerst)).toHaveLength(1);
  const samen = voegSamen(eerst, maakVers(later));
  expect(open(samen)).toHaveLength(0);
  expect(samen.problemen).toContainEqual(expect.objectContaining({ soort: 'regel', opgelostOp: expect.any(String) }));
  expect(samen.problemen[0]!.advies).toBe(eerst.problemen[0]!.advies);
});

test('oudere of even oude gegevens veranderen niets', () => {
  expect(voegSamen(later, maakVers(eerst))).toBe(later);
  expect(voegSamen(later, maakVers(later))).toBe(later);
});

test('laatjes houden wat de pagina al wist en zijn eerlijk over nieuwe boeken', () => {
  const nieuw = structuredClone(later);
  const boeken = nieuw.laatjes.find(({ naam }) => naam === 'Treinen')!.boeken;
  boeken.push({ ...boeken[0]!, pad: 'src/lib/3d/trein/erbij.ts' });
  const samen = voegSamen(eerst, maakVers(nieuw)).laatjes.find(({ naam }) => naam === 'Treinen')!.boeken;
  expect(samen.find(({ pad }) => pad === BAK)?.gebruiktDoor).toEqual(['src/main.tsx']);
  expect(samen.at(-1)).toMatchObject({ pad: 'src/lib/3d/trein/erbij.ts', gebruiktDoor: null });
});

test.each<[string, (vers: Record<string, unknown>) => unknown]>([
  ['niets', () => null],
  ['een lijst', () => []],
  ['een andere vorm', (v) => ({ ...v, vorm: 2 })],
  ['een onmogelijke tijd', (v) => ({ ...v, gemaakt: 'morgen' })],
  ['een tijd ver in de toekomst', (v) => ({ ...v, gemaakt: '2999-01-01T00:00:00.000Z' })],
  ['een ontbrekend deel', (v) => ({ ...v, taken: undefined })],
  ['een onbekende handeling', (v) => ({ ...v, gebeurtenissen: [{ ...(v.gebeurtenissen as Gebeurtenis[])[0], soort: 'hackt' }] })],
  ['opmaak als kenmerk', (v) => ({ ...v, versie: '<img src=x>' })],
  ['een geërfde naam als soort', (v) => ({ ...v, problemen: [{ ...(v.problemen as Probleem[])[0], soort: 'constructor' }] })],
  ['tekst die veel te lang is', (v) => ({ ...v, adviezen: ['x'.repeat(5000)] })],
])('%s uit de database wordt genegeerd', (_naam, verander) => {
  expect(keur(verander({ ...maakVers(later) }), Date.now())).toBeUndefined();
});

test('het pakketje blijft klein genoeg; oude informatie gaat er het eerst uit', () => {
  const druk = structuredClone(later);
  const [handeling, probleem] = [druk.gebeurtenissen[0]!, druk.problemen[0]!];
  druk.gebeurtenissen = Array.from({ length: 5000 }, (_, i) => ({ ...handeling, id: `n${i}`, omschrijving: 'é'.repeat(130) }));
  druk.problemen = Array.from({ length: 450 }, (_, i) => ({ ...probleem, id: `p${i}`, opgelostOp: undefined }));
  const vers = maakVers(druk);
  expect(bytes(vers)).toBeLessThanOrEqual(MAX_BYTES);
  expect(vers.problemen).toHaveLength(450);
  expect(vers.gebeurtenissen.at(-1)!.id).toBe('n4999');
  expect(keur(uitDatabase(vers), Date.now())).toBeDefined();
  expect(() => maakVers(druk, 1000)).toThrow('past niet');
});

test('er gaat niets persoonlijks of geheims mee', () => {
  const tekst = JSON.stringify(maakVers(later));
  expect(tekst).toContain('Trein');
  for (const verboden of [proef.project, TREIN, '/home/', '.env', 'geheim', 'toolu_', 'example.nl', 'export const'])
    expect(tekst).not.toContain(verboden);
});

test('een volgende keer lezen gaat verder waar het gebleven was, met dezelfde uitkomst', async () => {
  const kamer = proef.kamer();
  const heel = await kamer.verzamel();
  kamer.onthoud();
  proef.handeling('Read', { file_path: `${proef.werkmap}/${BAK}` });
  const verder = await proef.kamer().verzamel();
  const ids = verder.gebeurtenissen.map(({ id }) => id);
  expect(ids).toEqual(expect.arrayContaining(heel.gebeurtenissen.map(({ id }) => id)));
  expect(ids).toHaveLength(heel.gebeurtenissen.length + 1);
});
