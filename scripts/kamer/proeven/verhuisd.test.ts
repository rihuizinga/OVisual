// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { haalOp, leesVerhuisd } from '../bron/verhuisd.ts';
import { maakDeelbaar } from '../deelbaar.ts';
import { computervakken } from '../logica/computers.ts';
import { werkstanden } from '../logica/status.ts';
import { maakProefproject, minuten } from './proefproject.ts';

let proef: ReturnType<typeof maakProefproject>;
beforeEach(() => (proef = maakProefproject()));
afterEach(() => proef.ruimOp());

const meting = (tijd: string) => ({
  ...{ tijd, kernen: 4, belasting: 1 },
  ...{ geheugen: { gebruikt: 1, totaal: 4 }, schijf: { gebruikt: 1, totaal: 4 } },
});
const lijst = (...documenten: [string, unknown, string?][]) =>
  documenten.map(([id, data, updatedAt = '1']) => JSON.stringify({ id, data, updatedAt })).join('\n');
const NU: [string, unknown] = ['nu', {}];

test('elke rol die naar een eigen computer verhuist telt mee, zonder dat hij ergens genoemd staat', async () => {
  proef.handeling('Edit', { file_path: `${proef.werkmap}/src/lib/3d/trein/bak.ts` }, minuten(40));
  const bord = async () => {
    const stand = await proef.kamer().verzamel();
    return werkstanden(stand, Date.now(), true).find(({ rol }) => rol === 'Geluid')?.bord;
  };
  expect(await bord()).toBe('Onbekend');
  const verslag = { tijd: minuten(3), doe: 'Ik ga verder op mijn eigen computer.' };
  const alles = lijst(
    NU,
    ['computer-geluid', meting(minuten(2))],
    ['verslag-geluid', { regels: [verslag] }],
    ['lijst-geluid', { taken: [] }],
  );
  expect(haalOp(proef.project, alles)).toEqual(['verslag-geluid', 'lijst-geluid']);
  expect(await bord()).toBe('Op eigen computer');
  // Een tweede keer is er niets nieuws, en komt er dus ook niets dubbel.
  expect(haalOp(proef.project, alles)).toEqual([]);
  expect(readFileSync(join(proef.project, '.huiskamer/verslag/geluid.jsonl'), 'utf8').trim().split('\n')).toHaveLength(1);
});

test('wie al vertelt maar nog niets meet, werkt ook op een eigen computer; wie terug is, niet meer', async () => {
  const verslag = (tijd: string) => lijst(NU, ['verslag-geluid', { regels: [{ tijd, doe: 'Ik begin op mijn eigen computer.' }] }]);
  const kijk = async () => {
    const stand = await proef.kamer().verzamel();
    return { eigen: stand.eigen, bord: werkstanden(stand, Date.now(), true).find(({ rol }) => rol === 'Geluid')?.bord };
  };
  proef.handeling('SubagentHandback', { message: 'af' }, minuten(9));
  haalOp(proef.project, verslag(minuten(8)));
  expect(await kijk()).toMatchObject({ bord: 'Op eigen computer', eigen: [{ rol: 'Geluid', kaal: true }] });
  proef.handeling('SubagentHandback', { message: 'weer af' }, minuten(1));
  expect((await kijk()).bord).toBe('Klaar');
});

test('een verdwenen computer wordt vergeten, maar alleen als de lijst volledig was', () => {
  const eerste = minuten(9);
  haalOp(proef.project, lijst(NU, ['computer-weer', meting(eerste)]));
  haalOp(proef.project, lijst(NU, ['computer-weer', meting(minuten(1)), '2']));
  expect(leesVerhuisd(proef.project, [])).toMatchObject([{ rol: 'Weer', sinds: eerste }]);
  haalOp(proef.project, lijst(['verslag-x', { regels: [] }]));
  expect(leesVerhuisd(proef.project, [])).toHaveLength(1);
  haalOp(proef.project, lijst(NU));
  expect(leesVerhuisd(proef.project, [])).toEqual([]);
});

test('kapotte of vreemde documenten schrijven niets', () => {
  const kapot = lijst(['computer-../../x', meting(minuten(1))], ['computer-weer', { kernen: 0 }], ['verslag-weer', { regels: 'x' }]);
  const tekst = `${kapot}\n{half`;
  haalOp(proef.project, tekst);
  expect(leesVerhuisd(proef.project, [])).toEqual([]);
  expect(existsSync(join(proef.project, '.huiskamer/verslag/weer.jsonl'))).toBe(false);
});

test('een nieuwe agent bij een wens krijgt meteen een plek, een computer en een lijst, en zegt eerlijk dat hij net begint', async () => {
  const wens = { id: 'met-de-boot', tekst: 'Met de boot', stand: 'gepland', rollen: ['Boot'] };
  proef.schrijfHoofd(
    '.huiskamer/wensen.json',
    JSON.stringify({ wensen: [wens, { ...wens, id: 'oud', stand: 'online', rollen: ['Weg'] }] }),
  );
  proef.handeling('Read', { file_path: `${proef.werkmap}/src/main.tsx` });
  const kijk = async (later = 0) => {
    const stand = maakDeelbaar(await proef.kamer().verzamel());
    const standen = werkstanden(stand, Date.now() + later, true);
    const werk = standen.find(({ rol }) => rol === 'Boot');
    const kast = computervakken(stand, new Map(), standen, Date.now()).find(({ naam }) => naam === 'Boot');
    return { bord: werk?.bord, sinds: werk?.taak.begonnen, kast: kast?.soort, prio: stand.prio.find(({ rol }) => rol === 'Boot')?.taken };
  };
  const eerst = await kijk();
  expect(eerst).toMatchObject({ bord: 'Begint net', kast: 'leeg', prio: [{ id: 'met-de-boot', stand: 'open' }] });
  expect((await kijk()).sinds).toBe(eerst.sinds);
  expect((await kijk(3 * 60 * 60_000)).bord).toBe('Onbekend');
  expect((await proef.kamer().verzamel()).taken.some(({ rol }) => rol === 'Weg')).toBe(false);
  // Zodra de agent zich zelf meldt, gelden de eigen gegevens.
  const eigenlijst = { taken: [{ id: 'boot-1', tekst: 'De steiger', stand: 'bezig' }] };
  const regels = [{ tijd: minuten(0), doe: 'Ik maak de steiger.' }];
  haalOp(proef.project, lijst(NU, ['computer-boot', meting(minuten(0))], ['lijst-boot', eigenlijst], ['verslag-boot', { regels }]));
  expect(await kijk(1000)).toMatchObject({ bord: 'Op eigen computer', prio: [{ id: 'boot-1' }] });
});
