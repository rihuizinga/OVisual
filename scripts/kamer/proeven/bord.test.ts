// @vitest-environment node
import { expect, test } from 'vitest';
import { leesDuwen, leesUitslag, type Loop, verseUitslag } from '../bron/tekens/github.ts';
import { leesSessies } from '../bron/tekens/sessies.ts';
import { maakDeelbaar } from '../deelbaar.ts';
import { opBordvolgorde, oordeel, tijdOpBord } from '../logica/bordstand.ts';
import { keur } from '../logica/keuring.ts';
import { type Bordstatus, type Werkstand, werkstanden } from '../logica/status.ts';
import { maakVers, voegSamen } from '../logica/vers.ts';
import type { Stand, Taak, Tekens, Verhuisd, Verslag } from '../typen.ts';

const NU = Date.parse('2026-12-27T11:00:00.000Z');
const uren = (aantal: number) => new Date(NU - aantal * 3_600_000).toISOString();

const taak = { id: 'verslag:Bus', rol: 'Bus', omschrijving: 'Werkt op een eigen computer', begonnen: uren(20), laatsteTeken: uren(9) };
const LEEG = { gelukt: '', lastig: '', nodig: '', straks: '' };
interface Weet {
  verslag?: number;
  meting?: number;
  uit?: boolean;
  duw?: number;
  draait?: 'ja' | 'nee' | 'uit';
  gezien?: number;
}
function maakStand({ verslag = 9, meting = 9, uit, duw, draait, gezien = 0.1 }: Weet): Stand {
  const verslagen: Verslag[] = [{ rol: 'Bus', tijd: uren(verslag), doe: 'Ik rijd een ronde.', ...LEEG }];
  const eigen: Verhuisd[] = [{ rol: 'Bus', sinds: uren(20), laatst: uren(meting), ...(uit && { uit }) }];
  const tekens: Tekens = { gezien: uren(gezien), rollen: [{ rol: 'Bus', ...(duw !== undefined && { duw: uren(duw) }), draait }] };
  const taken: Taak[] = [{ ...taak, klaar: false, samengevoegd: null, eigenCommits: 0, wijzigingen: [] }];
  return {
    ...{ gemaakt: uren(0), bron: 'live', versie: 'abc1234', gebeurtenissen: [], taken, verslagen, eigen, tekens, prio: [] },
    ...{ laatjes: [], problemen: [], controle: null, geschiedenis: [] },
  };
}
const bus = (weet: Weet) => werkstanden(maakStand(weet), NU, true)[0]!;

test('Onbekend is alleen wie we echt niet zien', () => {
  expect(bus({})).toMatchObject({ bord: 'Onbekend', laatst: uren(9) });
  expect(bus({ draait: 'ja' })).toMatchObject({ bord: 'Werkt, lang geen verslag', laatst: uren(9), houding: 'typt' });
  expect(bus({ duw: 0.5 })).toMatchObject({ bord: 'Werkt, lang geen verslag', laatst: uren(0.5) });
  expect(bus({ draait: 'nee' })).toMatchObject({ bord: 'Even stil' });
  expect(bus({ verslag: 1 })).toMatchObject({ bord: 'Op eigen computer' });
  // De koerier keek te lang geleden: dan weten we het niet meer.
  expect(bus({ draait: 'ja', gezien: 1 })).toMatchObject({ bord: 'Onbekend' });
});

test('wie uit staat heet Uit, tot er weer een echt teken komt', () => {
  expect(bus({ uit: true, meting: 8 })).toMatchObject({ bord: 'Uit', laatst: uren(8) });
  expect(bus({ draait: 'uit', duw: 0.5 })).toMatchObject({ bord: 'Uit' });
  expect(bus({ uit: true, meting: 8, draait: 'ja' })).toMatchObject({ bord: 'Werkt, lang geen verslag' });
  expect(bus({ uit: true, meting: 8, verslag: 1 })).toMatchObject({ bord: 'Op eigen computer' });
});

test('terugkijken gebruikt geen tekens van later', () => {
  const toen = werkstanden(maakStand({ duw: 1, draait: 'ja' }), NU - 8 * 3_600_000, false)[0];
  expect(toen).toMatchObject({ bord: 'Op eigen computer', laatst: uren(9) });
});

test('de volgorde: vraag, werk met het nieuwste bovenaan, stil, klaar, uit', () => {
  const rij = (bord: Bordstatus, laatst: number) => ({ rol: `${bord} ${laatst}`, bord, laatst: uren(laatst) }) as Werkstand;
  const door = [
    rij('Uit', 0),
    rij('Klaar', 1),
    rij('Op eigen computer', 3),
    rij('Onbekend', 2),
    rij('Aan het werk', 1),
    rij('Vraag aan jou', 9),
  ];
  expect(opBordvolgorde(door).map(({ rol }) => rol)).toEqual([
    'Vraag aan jou 9',
    'Aan het werk 1',
    'Op eigen computer 3',
    'Onbekend 2',
    'Klaar 1',
    'Uit 0',
  ]);
});

test('een tijd van een andere dag leest nooit als vandaag', () => {
  expect(tijdOpBord('2026-12-27T10:52:00Z', NU)).toBe('11:52');
  expect(tijdOpBord('2026-12-26T20:54:00Z', NU)).toBe('gisteren');
  // In Nederland is het dan al de volgende dag.
  expect(tijdOpBord('2026-12-26T23:30:00Z', NU)).toBe('00:30');
  expect(tijdOpBord('2026-12-24T12:00:00Z', NU)).toBe('24 dec');
});

const loop = (name: string, conclusion: string | null, uur: number, status = 'completed'): Loop => ({
  ...{ name, status, conclusion, updated_at: uren(uur) },
});
const SHA = '67c0ccab672036e9f5901c5ea91f7526ff0fb20f';

test('de hoofdversie krijgt alleen een uitslag van GitHub over precies die versie', () => {
  expect(leesUitslag(SHA, [])).toBeNull();
  expect(leesUitslag(SHA, [loop('Controle', 'cancelled', 1)])).toBeNull();
  // De website kan ook om een andere reden niet online komen.
  expect(leesUitslag(SHA, [loop('Website op Pages', 'failure', 1)])).toBeNull();
  expect(leesUitslag(SHA, [loop('Controle', 'failure', 1)])).toEqual({ versie: '67c0ccab', tijd: uren(1), uitslag: 'fout' });
  expect(leesUitslag(SHA, [loop('Controle', 'failure', 1), loop('Controle', 'success', 2)])).toMatchObject({ uitslag: 'goed' });
  expect(leesUitslag(SHA, [loop('Controle', null, 0, 'in_progress')])).toMatchObject({ uitslag: 'loopt' });
  const controle = leesUitslag(SHA, [loop('Controle', 'success', 1)]);
  expect(verseUitslag({ gelezen: uren(0.2), duwen: {}, controle }, NU)).toEqual(controle);
  expect(verseUitslag({ gelezen: uren(2), duwen: {}, controle }, NU)).toBeNull();
});

test('de zin op het bord zegt eerlijk of er een verse uitslag is', () => {
  const zin = (uitslag: 'goed' | 'fout' | 'loopt', uur = 1) => oordeel([], { versie: 'abc', tijd: uren(uur), uitslag }, NU)[0];
  expect(oordeel([], null, NU)).toEqual(['Hoofdversie: geen verse controle', 'Op te ruimen: niets']);
  expect(zin('goed')).toBe('Hoofdversie: goedgekeurd om 11:00');
  expect(zin('goed', 20)).toBe('Hoofdversie: goedgekeurd gisteren');
  expect(zin('fout')).toBe('Hoofdversie: afgekeurd om 11:00');
  expect(zin('loopt')).toBe('Hoofdversie: wordt nu nagekeken');
  // Terugkijken: die uitslag was er toen nog niet.
  expect(zin('goed', -1)).toBe('Hoofdversie: geen verse controle');
});

test('alleen werk op de eigen takken telt, en een oude tijd wint nooit', () => {
  const duw = (ref: string, uur: number, soort = 'push') => ({ ref: `refs/heads/${ref}`, timestamp: uren(uur), activity_type: soort });
  const lijst = [
    duw('bouw/bus', 3),
    duw('beeld/bus', 2),
    duw('bouw/bus', 1, 'branch_deletion'),
    duw('main', 0),
    duw('controle/samen', 0),
  ];
  expect(leesDuwen(lijst, { bus: uren(5), trein: uren(4) })).toEqual({ bus: uren(2), trein: uren(4) });
});

test('van sessies wordt alleen een rol en één vast woord bewaard', () => {
  expect(leesSessies(['bus=ja', 'schoonmaak=uit'], uren(0))).toEqual({ tijd: uren(0), rollen: { bus: 'ja', schoonmaak: 'uit' } });
  for (const fout of ['bus=session_01', 'Bus Agent=ja', 'bus=ja tekst', '/home/bus=ja', 'bus'])
    expect(() => leesSessies([fout], uren(0))).toThrow();
});

test('tekens en uitslag komen heel op de pagina aan; een vervallen uitslag verdwijnt daar ook', () => {
  const github = { versie: '67c0ccab', tijd: uren(1), uitslag: 'goed' as const };
  const vers = JSON.parse(JSON.stringify(maakVers(maakDeelbaar({ ...maakStand({ duw: 1, draait: 'ja' }), github })))) as unknown;
  const goed = keur(vers, NU);
  expect(goed).toMatchObject({ github, tekens: { rollen: [{ rol: 'Bus', duw: uren(1), draait: 'ja' }] } });
  const oud = { ...maakStand({}), gemaakt: uren(1), github };
  expect(voegSamen(oud, goed!)).toMatchObject({ github, tekens: goed!.tekens });
  expect(voegSamen(oud, { ...goed!, github: undefined }).github).toBeUndefined();
  expect(keur({ ...goed, tekens: { rollen: [{ rol: 'Bus', draait: 'misschien' }] } }, NU)).toBeUndefined();
});
