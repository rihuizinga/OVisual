// @vitest-environment node
import { afterEach, beforeEach, expect, test } from 'vitest';
import { isDeelbaar, leesVerslag } from '../bron/verslagen.ts';
import { maakDeelbaar } from '../deelbaar.ts';
import { schoneTekst, vindGevoelig } from '../bron/schoon.ts';
import { taakUitVerslag } from '../logica/elders.ts';
import { heeftHulpNodig, werkstanden } from '../logica/status.ts';
import { vertelling } from '../scherm/vertelling.ts';
import type { Stand, Taak, Verslag } from '../typen.ts';
import { maakProefproject, minuten, TREIN } from './proefproject.ts';

let proef: ReturnType<typeof maakProefproject>;
beforeEach(() => (proef = maakProefproject()));
afterEach(() => proef.ruimOp());

const zeg = (delen: Partial<Verslag>): Verslag => ({
  ...{ rol: 'Geluid', tijd: minuten(5), doe: 'Ik maak de deuren.', gelukt: '', lastig: '', nodig: '', straks: '' },
  ...delen,
});
const stand = (...verslagen: Verslag[]) => ({ verslagen, taken: [], gebeurtenissen: [] }) as unknown as Stand;
const lees = (s: Stand, moment = Date.now()) => Object.values(vertelling(s, 'Geluid', moment, moment)).join('');

const WERK = { rol: 'Geluid', taak: { id: 't', rol: 'Geluid', begonnen: minuten(30), klaar: false } as Taak };

test('wie niets vertelde, krijgt geen verzonnen woorden', () => {
  expect(lees(stand())).toContain('Heeft nog niets verteld.');
});

test('lege velden blijven weg en geen probleem wordt gewoon gezegd', () => {
  const tekst = lees(stand(zeg({})));
  expect(tekst).toContain('Op dit moment loop ik nergens tegenaan.');
  expect(tekst).toContain('5 min geleden');
  expect(tekst).not.toMatch(/Wat is gelukt|Wat ik nodig heb|verouderd/);
});

test('terugkijken toont het verslag van toen, en oude verslagen staan onder Eerder', () => {
  const s = stand(zeg({ tijd: minuten(50), doe: 'Eerst dit.', lastig: 'De deur klemt.', nodig: 'Een foto.' }), zeg({ doe: 'Nu dat.' }));
  expect(lees(s)).toMatch(/Nu dat\.[\s\S]*Eerder \(1\)[\s\S]*Eerst dit\./);
  expect(lees(s, Date.now() - 10 * 60_000)).not.toContain('Nu dat.');
  expect(lees(s, Date.now() - 10 * 60_000)).toContain('Dit kan verouderd zijn');
  expect(heeftHulpNodig(s, 'Geluid', Date.now())).toBe(false);
  expect(heeftHulpNodig(s, 'Geluid', Date.now() - 10 * 60_000)).toBe(true);
});

test('het uitroepteken komt alleen bij wie echt vastzit', () => {
  const aandacht = (delen: object) => heeftHulpNodig({ ...stand(), ...delen } as Stand, 'Geluid', Date.now());
  expect(aandacht({ verslagen: [zeg({ lastig: 'Het is veel werk.' })] })).toBe(false);
  expect(aandacht({ verslagen: [zeg({ lastig: 'De deur klemt.', nodig: 'Een foto.' })] })).toBe(true);
  const toets = (status: string, min: number) => ({ agent: 't', soort: 'toets', status, tijd: minuten(min), bestanden: [] });
  const bord = (...gebeurtenissen: object[]) =>
    werkstanden({ ...stand(), taken: [WERK.taak], gebeurtenissen } as unknown as Stand, Date.now(), true)[0]!.bord;
  expect(bord(toets('fout', 9))).toBe('In reparatie');
  expect(bord(toets('fout', 9), toets('loopt', 1))).toBe('In reparatie');
  expect(bord(toets('fout', 9), toets('gelukt', 2))).toBe('Aan het werk');
});

test('een keurmeester laat de laatste uitslag zien, ook als die nu iets anders doet', () => {
  const rol = 'Code Keurmeester';
  const verslagen = [zeg({ rol, tijd: minuten(20), gelukt: 'De deuren zijn goed.' }), zeg({ rol, doe: 'Ik kijk verder.' })];
  const { rest } = vertelling(stand(...verslagen), rol, Date.now(), Date.now());
  expect(rest).toMatch(/Wat ik het laatst vond[\s\S]*De deuren zijn goed\.[\s\S]*20 min geleden/);
  expect(vertelling(stand(zeg({ rol })), rol, Date.now(), Date.now()).rest).toContain('Nog geen uitslag verteld.');
});

test('sleutels in elke bekende vorm worden weggehaald en houden het delen tegen', () => {
  const nep = 'a1B2c3D4e5'.repeat(4);
  const vormen = [
    `github_pat_${nep}`,
    `ghs_${nep}`,
    `ghp_${nep}`,
    `Bearer ${nep}`,
    `sk-${nep}`,
    `xoxb-${nep}`,
    'AKIA' + 'ABCD1234EFGH5678',
    nep,
  ];
  for (const sleutel of [...vormen, `eyJhbGciOi.${nep}.x`, `${'0a1b2c3d'.repeat(5)}`]) {
    const zin = `Werk met ${sleutel} erbij`;
    expect(schoneTekst(zin), sleutel).toBe('Werk met … erbij');
    expect(vindGevoelig(JSON.stringify({ zin })), sleutel).not.toEqual([]);
  }
  expect(vindGevoelig('src/lib/3d/station/bouwStationswereld.ts en taak-0a1b2c3d4e op 2026-12-26T10:00:00.000Z')).toEqual([]);
  expect(schoneTekst('Trein 3D: draaideuren 2e klas')).toBe('Trein 3D: draaideuren 2e klas');
});

test('wie op een eigen computer werkt, staat nooit stil omdat hier geen logboek is', () => {
  const taak = { ...WERK.taak, rol: 'Weer', klaar: true, laatsteTeken: minuten(29), eigenCommits: 1, wijzigingen: [] };
  const gebeurtenissen = [{ agent: 't', soort: 'klaar', status: 'gelukt', tijd: minuten(29), bestanden: [] }];
  const kijk = (...verslagen: Verslag[]) =>
    werkstanden({ ...stand(...verslagen), taken: [taak], gebeurtenissen } as unknown as Stand, Date.now(), true)[0];
  expect(kijk()).toMatchObject({ bord: 'Wacht op controle' });
  expect(kijk(zeg({ rol: 'Weer', tijd: minuten(25) }))).toMatchObject({
    bord: 'Op eigen computer',
    houding: 'typt',
    laatst: minuten(25),
  });
  expect(kijk(zeg({ rol: 'Weer', lastig: 'Vast.', nodig: 'Hulp.' }))).toMatchObject({ bord: 'Heeft hulp nodig', elders: true });
  const nieuw = taakUitVerslag('Weer', [zeg({ rol: 'Weer', tijd: minuten(9) })]);
  const zonderLog = { ...stand(zeg({ rol: 'Weer', tijd: minuten(9) })), taken: [nieuw] } as Stand;
  expect(werkstanden(zonderLog, Date.now(), true)[0]).toMatchObject({ rol: 'Weer', bord: 'Op eigen computer' });
});

test('tekst van een agent kan geen code in de pagina zetten', () => {
  expect(lees(stand(zeg({ doe: '<img src=x onerror=alert(1)>' })))).not.toContain('<img');
});

test('kapotte regels en tijden in de toekomst tellen niet mee', () => {
  expect(leesVerslag('Geluid', '{half', Date.now())).toBeUndefined();
  expect(leesVerslag('Geluid', JSON.stringify({ tijd: minuten(-60), doe: 'Later' }), Date.now())).toBeUndefined();
  expect(leesVerslag('Geluid', JSON.stringify({ tijd: minuten(1), doe: 7 }), Date.now())).toBeUndefined();
});

test.each(['zie /home/iemand/map', 'mail naar jan@example.nl', 'in src/lib/zon.ts', 'sleutel sk-abc123def456ghi789jkl'])(
  'een verslag met "%s" gaat niet mee in de export',
  (nodig) => expect(isDeelbaar(zeg({ nodig }))).toBe(false),
);
test('gewone zinnen met een schuine streep mogen wel mee', () => {
  expect(isDeelbaar(zeg({ doe: 'Ik test de in/uitstap om 12.30 uur, 24/7.' }))).toBe(true);
});

test('de deelbare versie bevat geen paden, nummers van agents of geheimen', async () => {
  proef.handeling(
    'Bash',
    { command: `cat ${proef.project}/.env && curl -H "token: abc" https://voorbeeld.nl` },
    minuten(3),
    'GEHEIM=nooit-tonen',
  );
  proef.handeling('Read', { file_path: `${proef.project}/.env` });
  const tekst = JSON.stringify(maakDeelbaar(await proef.kamer().verzamel()));
  expect(tekst).toContain('Geluid');
  for (const verboden of [proef.project, TREIN, 'nooit-tonen', 'toolu_', 'voorbeeld.nl', 'example.nl', '.env'])
    expect(tekst).not.toContain(verboden);
});
