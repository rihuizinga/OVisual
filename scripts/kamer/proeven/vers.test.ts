// @vitest-environment node
import { afterAll, beforeAll, expect, test } from 'vitest';
import { maakDeelbaar } from '../deelbaar.ts';
import { meetBotsingen } from '../kwaliteit/meet.ts';
import { aantalBestanden, aantalCode, aantalVan } from '../logica/inkorten.ts';
import { keur } from '../logica/keuring.ts';
import { bytes, MAX_BYTES, maakVers, type Vers, voegSamen } from '../logica/vers.ts';
import type { Gebeurtenis, Probleem, Stand } from '../typen.ts';
import { LANGE_REGEL, maakProefproject, TREIN } from './proefproject.ts';

const BAK = 'src/lib/3d/trein/bak.ts';
const proef = maakProefproject();
let eerst: Stand;
let later: Stand;
let oeroud: Stand;

beforeAll(async () => {
  const kamer = proef.kamer();
  proef.handeling('Edit', { file_path: `${proef.werkmap}/${BAK}` });
  proef.schrijf(BAK, LANGE_REGEL);
  eerst = maakDeelbaar(await kamer.verzamel('momentopname'));
  oeroud = { ...eerst, gemaakt: '2020-01-01T00:00:00.000Z' };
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

test('de computer en het werk dat wordt nagekeken komen mee', () => {
  const nagekeken = [{ tijd: later.gemaakt, onderwerp: 'Trein: toilet' }];
  const vers = keur(uitDatabase(maakVers({ ...later, nagekeken })), Date.now())!;
  const samen = voegSamen(eerst, vers);
  expect(samen.computer).toEqual(later.computer);
  expect(samen.nagekeken).toEqual(nagekeken);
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
  expect(aantalVan(voegSamen(oeroud, vers).problemen.filter(({ opgelostOp }) => !opgelostOp))).toBe(450);
  expect(vers.gebeurtenissen.at(-1)!.id).toBe('n4999');
  expect(keur(uitDatabase(vers), Date.now())).toBeDefined();
});

/** Zo groot als de kamer op 26 december was, keer `maal`: 24 taken, 139 problemen en een volle kast. */
function groteStand(maal: number): Stand {
  const groot = structuredClone(later);
  const [taak, probleem, boek] = [groot.taken[0]!, groot.problemen[0]!, groot.laatjes.flatMap(({ boeken }) => boeken)[0]!];
  const reeks = <T>(aantal: number, maak: (i: number) => T) => Array.from({ length: aantal }, (_, i) => maak(i));
  const zin = 'Ik werk aan iets moois en vertel er kort over. '.repeat(3);
  const tijd = (i: number) => new Date(Date.parse(groot.gemaakt) - i * 1000).toISOString();
  const wijziging = (t: number) => (i: number) =>
    ({ pad: `src/lib/3d/trein/deel-${t}/bestand-${i}.ts`, soort: 'nieuw', tijd: tijd(i), regels: 90, bewaard: true }) as const;
  groot.taken = reeks(24 * maal, (t) => ({
    ...{ ...taak, id: `taak-${t}`, rol: `Rol${t % 24}`, eigenCommits: 2, klaar: t % 4 === 0, samengevoegd: false },
    wijzigingen: reeks(30 * maal, wijziging(t)),
  }));
  groot.problemen = reeks(139 * maal, (i) => ({ ...probleem, id: `p${i}`, rol: `Rol${i % 24}`, titel: zin, opgelostOp: undefined }));
  groot.laatjes[0]!.boeken = reeks(450 * maal, (i) => ({ ...boek, soort: 'code', pad: `src/lib/3d/trein/boek-${i}.ts` }));
  const verslag = (rol: string) => ({ rol, tijd: tijd(1), doe: zin, gelukt: zin, lastig: '', nodig: '', straks: zin });
  const rollen = groot.taken.slice(0, 24).map(({ rol }) => rol);
  groot.verslagen = rollen.flatMap((rol) => reeks(5, () => verslag(rol)));
  const lijstje = (rol: string) => reeks(6, (i) => ({ id: `${rol}-${i}`, tekst: 'Iets om te maken', stand: 'open' as const }));
  groot.prio = rollen.map((rol) => ({ rol, taken: lijstje(rol) }));
  return groot;
}

test.each([1, 3, 12])('ook een stand die %i keer zo groot is, komt aan met de echte aantallen', (maal) => {
  const groot = groteStand(maal);
  const vers = maakVers(groot);
  expect(bytes(vers)).toBeLessThanOrEqual(MAX_BYTES);
  expect(keur(uitDatabase(vers), Date.now())).toBeDefined();
  expect(new Set(vers.taken.map(({ rol }) => rol)).size).toBe(24);
  expect(vers.prio).toEqual(groot.prio);
  expect(new Set(vers.verslagen.map(({ rol }) => rol)).size).toBe(24);
  if (maal > 3) return;
  const samen = voegSamen(oeroud, vers);
  expect(samen.taken.map(aantalBestanden)).toEqual(groot.taken.map(aantalBestanden));
  expect(aantalVan(samen.problemen.filter(({ opgelostOp }) => !opgelostOp))).toBe(139 * maal);
  if (samen.laatjes[0]!.boeken.length) expect(aantalCode(samen.laatjes[0]!)).toBe(450 * maal);
  expect(vers.taken.filter(({ klaar }) => klaar).flatMap(({ wijzigingen }) => wijzigingen)).toEqual([]);
});

test('er gaat niet meer weg dan nodig, en wat nu speelt blijft volledig', () => {
  const groot = groteStand(1);
  const opgelost = Array.from({ length: 60 }, (_, i) => ({ ...groot.problemen[0]!, id: `o${i}`, opgelostOp: groot.gemaakt }));
  groot.problemen = [...groot.problemen, ...opgelost];
  const heel = bytes(maakVers(groot, 1e9));
  for (const max of [heel - 1, heel * 0.9, heel * 0.8, heel * 0.7]) {
    const vers = maakVers(groot, max);
    expect(bytes(vers)).toBeLessThanOrEqual(max);
    expect(bytes(vers)).toBeGreaterThan(max * 0.96);
    expect(vers.problemen.filter(({ opgelostOp }) => !opgelostOp)).toHaveLength(139);
    expect(vers.gebeurtenissen).toHaveLength(Math.min(150, groot.gebeurtenissen.length));
    expect(vers.prio).toEqual(groot.prio);
  }
  expect(maakVers(groot, heel).ingekort).toBeUndefined();
  expect(maakVers(groot, heel * 0.7).ingekort).toBe(true);
});

test('botsingen staan per tweetal, en niet met wie elders werkt', () => {
  const wijzigingen = ['a.ts', 'b.ts'].map((pad) => ({ pad, soort: 'nieuw', tijd: later.gemaakt, regels: 1, bewaard: true }) as const);
  const taken = ['Weer', 'Geluid', 'Winkel'].map((rol) => ({
    ...later.taken[0]!,
    rol,
    samengevoegd: false,
    wijzigingen: [...wijzigingen],
  }));
  expect(meetBotsingen(taken, new Set(['Winkel']))).toMatchObject([
    { id: 'botsing:Geluid+Weer', titel: 'Geluid en Weer werken in 2 dezelfde bestanden' },
  ]);
});

test('is de meettijd op, dan verdwijnt er niets en gaat de volgende ronde verder', async () => {
  const huis = maakProefproject();
  try {
    huis.handeling('Edit', { file_path: `${huis.werkmap}/${BAK}` });
    huis.schrijf(BAK, LANGE_REGEL);
    expect(open(await huis.kamer().verzamel())).toHaveLength(1);
    huis.schrijf(BAK, `${LANGE_REGEL}\n`);
    const krap = huis.kamer(-1);
    expect(open(await krap.verzamel())).toHaveLength(1);
    expect(krap.nogTeMeten()).toBeGreaterThan(0);
    huis.schrijf(BAK, 'export const bak = 6;\n');
    expect(open(await huis.kamer().verzamel())).toHaveLength(0);
  } finally {
    huis.ruimOp();
  }
});

test('er gaat niets persoonlijks of geheims mee', () => {
  const tekst = JSON.stringify(maakVers(later));
  expect(tekst).toContain('Geluid');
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
