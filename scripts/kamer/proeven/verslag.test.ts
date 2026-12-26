// @vitest-environment node
import { afterEach, beforeEach, expect, test } from 'vitest';
import { isDeelbaar, leesVerslag } from '../bron/verslagen.ts';
import { maakDeelbaar } from '../deelbaar.ts';
import { vraagtAandacht } from '../logica/status.ts';
import { vertelling } from '../scherm/vertelling.ts';
import type { Stand, Verslag } from '../typen.ts';
import { maakProefproject, minuten, TREIN } from './proefproject.ts';

let proef: ReturnType<typeof maakProefproject>;
beforeEach(() => (proef = maakProefproject()));
afterEach(() => proef.ruimOp());

const zeg = (delen: Partial<Verslag>): Verslag => ({
  ...{ rol: 'Trein', tijd: minuten(5), doe: 'Ik maak de deuren.', gelukt: '', lastig: '', nodig: '', straks: '' },
  ...delen,
});
const stand = (...verslagen: Verslag[]) => ({ verslagen }) as Stand;
const lees = (s: Stand, moment = Date.now()) => Object.values(vertelling(s, 'Trein', moment, moment)).join('');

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
  const s = stand(zeg({ tijd: minuten(50), doe: 'Eerst dit.', lastig: 'De deur klemt.' }), zeg({ doe: 'Nu dat.' }));
  expect(lees(s)).toMatch(/Nu dat\.[\s\S]*Eerder \(1\)[\s\S]*Eerst dit\./);
  expect(lees(s, Date.now() - 10 * 60_000)).not.toContain('Nu dat.');
  expect(lees(s, Date.now() - 10 * 60_000)).toContain('Dit kan verouderd zijn');
  expect(vraagtAandacht(s, 'Trein', Date.now())).toBe(false);
  expect(vraagtAandacht(s, 'Trein', Date.now() - 10 * 60_000)).toBe(true);
});

test('tekst van een agent kan geen code in de pagina zetten', () => {
  expect(lees(stand(zeg({ doe: '<img src=x onerror=alert(1)>' })))).not.toContain('<img');
});

test('kapotte regels en tijden in de toekomst tellen niet mee', () => {
  expect(leesVerslag('Trein', '{half', Date.now())).toBeUndefined();
  expect(leesVerslag('Trein', JSON.stringify({ tijd: minuten(-60), doe: 'Later' }), Date.now())).toBeUndefined();
  expect(leesVerslag('Trein', JSON.stringify({ tijd: minuten(1), doe: 7 }), Date.now())).toBeUndefined();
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
  expect(tekst).toContain('Trein');
  for (const verboden of [proef.project, TREIN, 'nooit-tonen', 'toolu_', 'voorbeeld.nl', 'example.nl', '.env'])
    expect(tekst).not.toContain(verboden);
});
