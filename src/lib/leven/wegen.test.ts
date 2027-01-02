import { expect, test } from 'vitest';
import { zoekStartplek } from '@/lib/3d/wereld/waar/startplekken';
import { TAKEN, TREKKEN, trekken, type Taak } from './keuzes';
import { profiel, verwerk } from './voortgang';
import { aanpak, nood, nuTeDoen, PLEKKEN, TEKENS } from './wegen';

test('de wegwijzer gebruikt dezelfde plekken als de kaart', () => {
  for (const { id, plek } of Object.values(PLEKKEN)) {
    // De bibliotheek is geen beginplek; de kaart leest haar plek uit dezelfde lijst.
    if (id === PLEKKEN.bieb.id) continue;
    const { lat, lng } = zoekStartplek(id)!.opKaart;
    // Bij een gebouw wijst de kaart naar de gevel; het spel telt je mee binnen 28 meter.
    expect(Math.hypot((lat - plek.lat) * 111_000, (lng - plek.lng) * 68_000), id).toBeLessThan(28);
  }
});

test('elke taak heeft uitleg en elke eigenschap een eigen teken', () => {
  for (const taak of Object.keys(TAKEN) as Taak[]) expect(aanpak(taak).hoe.length).toBeGreaterThan(10);
  expect(new Set(trekken.map((trek) => TEKENS[trek])).size).toBe(Object.keys(TREKKEN).length);
});

test('bovenaan staat je eigen keuze, anders de missie waar je mee bezig bent, en daarna de wensen', () => {
  const begin = profiel(['Sportief', 'Leergierig', 'Creatief'], 'De ontdekkingsreiziger', null);
  expect(nuTeDoen(begin, null)?.taak).toBe('stap');
  expect(nuTeDoen(begin, 'Creatief/piano')?.taak).toBe('piano');
  expect(nuTeDoen(begin, 'De ontdekkingsreiziger/varen')?.taak).toBe('stap');
  const verder = verwerk(begin, { stap: 150, markt: 1, kerk: 1 });
  expect(nuTeDoen(verder, 'De ontdekkingsreiziger/markt')?.taak).toBe('varen');
  const klaar = verwerk(verder, { varen: 1, lucht: 1, dak: 1 });
  expect(nuTeDoen(klaar, null)?.bron).toBe('Sportief');
  const wens = { fiets: 250, studie: 1, piano: 1 };
  const alles = verwerk(verwerk(klaar, wens), { tocht: 1000, lezen: 30, muziek: 20 });
  expect(nuTeDoen(alles, null)).toBeNull();
});

test('honger gaat voor moeheid', () => {
  const leven = profiel(['Sportief', 'Leergierig', 'Creatief'], 'De local', null);
  const met = (honger: number, energie: number) => nood({ ...leven, dag: { ...leven.dag, honger, energie } });
  expect([met(20, 90), met(85, 10), met(20, 15)]).toEqual([null, 'honger', 'moe']);
});
