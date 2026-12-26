// @vitest-environment node
import { afterEach, beforeEach, expect, test } from 'vitest';
import { isDeelbaar, leesVerslag } from '../bron/verslagen.ts';
import { maakDeelbaar } from '../deelbaar.ts';
import { schoneTekst, vindGevoelig } from '../bron/schoon.ts';
import { taakUitVerslag, zegtKlaar } from '../logica/elders.ts';
import { vraagtEigenaar, werkstanden } from '../logica/status.ts';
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
  expect(tekst).not.toMatch(/Wat is gelukt|Wil graag|Vraag aan jou|verouderd/);
});

test('terugkijken toont het verslag van toen, en oude verslagen staan onder Eerder', () => {
  const s = stand(zeg({ tijd: minuten(50), doe: 'Eerst dit.', nodig: 'Een foto.', voor: 'eigenaar' }), zeg({ doe: 'Nu dat.' }));
  expect(lees(s)).toMatch(/Nu dat\.[\s\S]*Eerder \(1\)[\s\S]*Eerst dit\./);
  expect(lees(s, Date.now() - 10 * 60_000)).not.toContain('Nu dat.');
  expect(lees(s, Date.now() - 10 * 60_000)).toContain('Dit kan verouderd zijn');
  expect(vraagtEigenaar(s, 'Geluid', Date.now())).toBe(false);
  expect(vraagtEigenaar(s, 'Geluid', Date.now() - 10 * 60_000)).toBe(true);
});

test('alleen een vraag aan de eigenaar vraagt aandacht; een wens is gewoon te lezen', () => {
  const aandacht = (delen: object) => vraagtEigenaar({ ...stand(), ...delen } as Stand, 'Geluid', Date.now());
  const wens = { lastig: 'De deur klemt.', nodig: 'Een foto.' };
  expect(aandacht({ verslagen: [zeg({ lastig: 'Het is veel werk.', voor: 'eigenaar' })] })).toBe(false);
  expect(aandacht({ verslagen: [zeg(wens)] })).toBe(false);
  expect(aandacht({ verslagen: [zeg({ ...wens, voor: 'eigenaar' })] })).toBe(true);
  expect(lees(stand(zeg(wens)))).toMatch(/Wil graag<\/h3><p>Een foto/);
  expect(lees(stand(zeg({ ...wens, voor: 'eigenaar' })))).toMatch(/Vraag aan jou<\/h3><p>Een foto/);
  const regel = (voor: unknown) =>
    leesVerslag('Geluid', JSON.stringify({ tijd: minuten(1), nodig: 'Een foto.', voor }), Date.now())?.voor;
  expect([regel('eigenaar'), regel('collega'), regel(undefined), regel('<b>')]).toEqual(['eigenaar', undefined, undefined, undefined]);
  const toets = (status: string, min: number) => ({ agent: 't', soort: 'toets', status, tijd: minuten(min), bestanden: [] });
  const verder = { agent: 't', soort: 'schrijft', status: 'gelukt', tijd: minuten(0.5), bestanden: [] };
  const bord = (...toetsen: object[]) => {
    const kamer = { ...stand(), taken: [WERK.taak], gebeurtenissen: [...toetsen, verder] } as unknown as Stand;
    const { zin, bord: status } = werkstanden(kamer, Date.now(), true)[0]!;
    expect(status).toBe('Aan het werk');
    return zin;
  };
  expect(bord(toets('fout', 9))).toBe('Herstelt een fout');
  expect(bord(toets('fout', 9), toets('loopt', 1))).toBe('Herstelt een fout');
  expect(bord(toets('fout', 9), toets('gelukt', 2))).toBe('Schrijft code');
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
  const taak = { ...WERK.taak, rol: 'Winkel', klaar: true, laatsteTeken: minuten(29), eigenCommits: 1, wijzigingen: [] };
  const gebeurtenissen = [{ agent: 't', soort: 'klaar', status: 'gelukt', tijd: minuten(29), bestanden: [] }];
  const eigen = [{ rol: 'Winkel', sinds: minuten(26), laatst: minuten(26) }];
  const kijk = (...verslagen: Verslag[]) =>
    werkstanden({ ...stand(...verslagen), taken: [taak], gebeurtenissen, eigen } as unknown as Stand, Date.now(), true)[0];
  const tijd = minuten(25);
  expect(kijk(zeg({ rol: 'Winkel', tijd }))).toMatchObject({ bord: 'Op eigen computer', houding: 'typt', laatst: tijd });
  expect(kijk(zeg({ rol: 'Winkel', lastig: 'Vast.', nodig: 'Hulp.', voor: 'eigenaar' }))).toMatchObject({
    bord: 'Vraag aan jou',
    elders: true,
  });
  const nieuw = taakUitVerslag('Weer', [zeg({ rol: 'Weer', tijd: minuten(9) })]);
  const zonderLog = { ...stand(zeg({ rol: 'Weer', tijd: minuten(9) })), taken: [nieuw] } as Stand;
  expect(werkstanden(zonderLog, Date.now(), true)[0]).toMatchObject({ rol: 'Weer', bord: 'Op eigen computer' });
});

test('wie hier werkt, staat nooit op een eigen computer, ook niet als oude handelingen ontbreken', () => {
  const kijk = (delen: Partial<Taak>) => {
    const taak = { ...WERK.taak, rol: 'QA', eigenCommits: 0, wijzigingen: [], laatsteTeken: minuten(20), ...delen } as Taak;
    return werkstanden({ ...stand(zeg({ rol: 'QA', tijd: minuten(3) })), taken: [taak] } as Stand, Date.now(), true)[0];
  };
  expect(kijk({ klaar: true })).toMatchObject({ bord: 'Klaar', laatst: expect.any(String) });
  expect(kijk({ klaar: false })).toMatchObject({ bord: 'Onbekend' });
  expect(kijk({ klaar: false, laatsteTeken: minuten(2) })).toMatchObject({ bord: 'Aan het werk' });
});

test('wie elders werkt, is pas klaar als het eigen dagboek dat duidelijk zegt', () => {
  const ja = [
    { doe: 'Ik ben klaar.' },
    { straks: 'Ik wacht op wat er het eerst nodig is.' },
    { gelukt: 'De vloer ligt. Alles is klaar.' },
  ];
  const nee = [
    { doe: 'Ik ben klaar met de vloer.' },
    { gelukt: 'Er zijn 24 vloeren klaar.' },
    { doe: 'Ik ben nog niet klaar.' },
    { doe: 'Ik ben klaar.', nodig: 'Een kaart.' },
    { straks: 'Ik wacht op de lift.' },
  ];
  for (const deel of ja) expect(zegtKlaar(zeg({ nodig: '', ...deel })), JSON.stringify(deel)).toBe(true);
  for (const deel of nee) expect(zegtKlaar(zeg({ nodig: '', ...deel })), JSON.stringify(deel)).toBe(false);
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
