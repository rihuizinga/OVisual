import { expect, test, vi } from 'vitest';
import type { Vertrek } from '@/services/ov/types';
import { maakEtappe, maakStop } from '@/lib/testdata';
import { graptekst, maakGrapkeuze } from './grapjes';
import { maakOmroeper, type Toegift } from './omroeper';
import { anderSpoor, rijdtBinnen, staatKlaar, valtUit, vertraagd, vertrekt, type Omroep } from './stationsomroep';
import { welkom, zoAankomst } from './treinomroep';
import { maakWachtrij } from './wachtrij';
import { knipZin } from './zinsdelen';

const omroep = (plek: Omroep['plek'], grap: Omroep['grap'] = { bij: 'welkom', laat: 0 }): Omroep =>
  ({ plek, onderwerp: 'a', tekst: 'Echt nieuws.', spraak: 'Echt nieuws.', belang: 2, grap });
const GRAPJES = Array.from({ length: 30 }, (_, i) => ({ opzet: `Vraag ${i}?`, clou: 'Antwoord.' }));

/** Hoeveel grapjes er in een lange reeks omroepen komen, en welke. */
function reeks(plek: Omroep['plek'], aantal: number, toeval: number, bron = GRAPJES) {
  const keuze = maakGrapkeuze(() => toeval);
  keuze.zetBron(() => bron);
  const gezegd: (number | string)[] = [];
  for (let i = 0; i < aantal; i++) {
    const grapje = keuze.kies(omroep(plek));
    if (!grapje) continue;
    keuze.begint(grapje, plek);
    gezegd.push(graptekst(grapje));
  }
  return gezegd;
}

test('hooguit één op de drie in de trein en één op de acht op het station, en nooit dezelfde', () => {
  for (const [plek, vaakst, minst] of [['trein', 16, 12], ['station', 6, 5]] as const) {
    // Het toeval op zijn vrijgevigst en op zijn zuinigst.
    expect(reeks(plek, 48, 0)).toHaveLength(vaakst);
    const gezegd = reeks(plek, 48, 0.99);
    expect(gezegd).toHaveLength(minst);
    expect(new Set(gezegd).size).toBe(gezegd.length);
  }
  expect(reeks('trein', 60, 0, GRAPJES.slice(0, 2))).toHaveLength(2);
});

const vertrek = (extra: Partial<Vertrek> = {}): Vertrek => ({
  rit: '1', naam: 'Sprinter', vervoerder: 'NS', bestemming: 'Dordrecht', via: [], richting: null, gepland: '2026-12-26T15:10:00Z',
  verwacht: '2026-12-26T15:10:00Z', spoor: '3', spoorGewijzigd: false, vervalt: false, meldingen: [], reden: null,
  opStation: false, ...extra,
});
const etappe = maakEtappe(maakStop('Delft', '14:40'), maakStop('Dordrecht', '15:05'), {
  naam: 'Sprinter', uitstapzijde: 'rechts', tussenstops: [maakStop('Rotterdam Blaak', '14:50')],
});

test('bij een storing, uitval, veel vertraging of haast valt er niets te lachen', () => {
  expect(rijdtBinnen(vertrek()).grap).toMatchObject({ bij: 'station' });
  expect(staatKlaar(vertrek({ reden: 'werk' })).grap).toBeDefined();
  for (const mis of [{ reden: 'storing' }, { vervalt: true }, { verwacht: '2026-12-26T15:16:00Z' }] as const) {
    expect(rijdtBinnen(vertrek(mis)).grap).toBeUndefined();
  }
  for (const maak of [vertrekt, vertraagd, valtUit, anderSpoor]) expect(maak(vertrek()).grap).toBeUndefined();
  expect(welkom(etappe).grap).toEqual({ bij: 'welkom', station: 'DEL', laat: 0, drukte: 'rustig' });
  expect(zoAankomst(etappe, etappe.aankomst).grap).toEqual({ bij: 'aankomst', station: 'DOR', laat: 0 });
  expect(zoAankomst(etappe, { ...etappe.aankomst, verwacht: '2026-12-26T15:20:00Z' }).grap).toBeUndefined();
});

test('ook de omroep in de trein is helemaal ingesproken', () => {
  for (const { spraak } of [welkom(etappe), zoAankomst(etappe, etappe.aankomst), zoAankomst(etappe, etappe.tussenstops[0]!)]) {
    expect(knipZin(spraak), spraak).not.toBeNull();
  }
});

function speel({ kan = true } = {}) {
  let klaar = () => {};
  const zeg = vi.fn((...[, , af]: Parameters<Toegift['zeg']>) => {
    klaar = af;
    return true;
  });
  const [toon, begint, gong, stop] = [vi.fn(), vi.fn(), vi.fn(), vi.fn(() => klaar())];
  const rij = maakWachtrij();
  rij.meld(omroep('trein'), 0);
  const toegift = { tekst: 'Een grapje.', zeg, kan: () => kan, begint };
  const omroeper = maakOmroeper(rij, { spreker: { zeg, stop }, gong, volume: () => 1, toon, toegift: () => toegift });
  let nu = 0;
  const verder = (sec: number) => {
    for (const eind = nu + sec * 1000; nu < eind; nu += 100) omroeper.ververs(nu);
  };
  const beeld = () => toon.mock.calls.map(([regel]) => (regel as { tekst: string } | null)?.tekst ?? null);
  return { rij, zeg, begint, gong, stop, verder, beeld, spraakKlaar: () => klaar(), nu: () => nu };
}

test('het grapje komt na het echte bericht, met een korte stilte, zonder tweede gong en met de goede ondertitel', () => {
  const { zeg, begint, gong, verder, beeld, spraakKlaar } = speel();
  verder(3);
  expect(beeld()).toEqual(['Echt nieuws.']);
  spraakKlaar();
  verder(0.5);
  expect(beeld()).toEqual(['Echt nieuws.', 'Een grapje.']);
  expect(zeg).toHaveBeenCalledOnce();
  verder(0.6);
  expect(zeg).toHaveBeenLastCalledWith('Een grapje.', 1, expect.any(Function), 'trein');
  spraakKlaar();
  verder(0.2);
  expect(beeld().at(-1)).toBeNull();
  expect([begint.mock.calls.length, gong.mock.calls.length]).toEqual([1, 1]);
});

test('is er geen opname, of wacht er al ander nieuws, dan komt er geen grapje', () => {
  for (const nieuws of [false, true]) {
    const { rij, begint, verder, spraakKlaar, nu } = speel({ kan: nieuws });
    verder(3);
    if (nieuws) rij.meld({ ...omroep('trein'), onderwerp: 'b', tekst: 'Meer.', belang: 1 }, nu());
    spraakKlaar();
    verder(1);
    expect(begint).not.toHaveBeenCalled();
  }
});

test('een belangrijke omroep breekt het grapje af', () => {
  const { rij, stop, verder, beeld, spraakKlaar, nu } = speel();
  verder(3);
  spraakKlaar();
  verder(1.5);
  rij.meld({ ...omroep('trein'), onderwerp: 'b', tekst: 'We komen zo aan.', belang: 5 }, nu());
  verder(0.2);
  expect(stop).toHaveBeenCalledOnce();
  verder(7);
  expect(beeld()).toEqual(['Echt nieuws.', 'Een grapje.', null, 'We komen zo aan.']);
});
