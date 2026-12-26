import { expect, test, vi } from 'vitest';
import { maakOmroeper, maakSpreker, type Omroepregel } from './omroeper';
import type { Omroep } from './stationsomroep';
import { maakWachtrij } from './wachtrij';

const MIN = 60_000;
const bericht = (tekst: string, extra: Partial<Omroep> = {}): Omroep =>
  ({ plek: 'station', onderwerp: tekst, tekst, spraak: tekst, belang: 1, ...extra });

test('zelfde bericht komt binnen vijf minuten niet terug, daarna wel', () => {
  const rij = maakWachtrij();
  expect(rij.meld(bericht('a'), 0)).toBe(true);
  expect(rij.volgende(0)?.tekst).toBe('a');
  rij.klaar(1000);
  expect(rij.meld(bericht('a'), 4 * MIN)).toBe(false);
  expect(rij.meld(bericht('a'), 5 * MIN)).toBe(true);
});

test('belangrijkste eerst, met stilte ertussen', () => {
  const rij = maakWachtrij({ tussenpozeSec: 6 });
  rij.meld(bericht('laag'), 0);
  rij.meld(bericht('hoog', { belang: 5 }), 0);
  expect(rij.volgende(0)?.tekst).toBe('hoog');
  expect(rij.volgende(9000)).toBeNull();
  rij.klaar(10_000);
  expect(rij.volgende(15_000)).toBeNull();
  expect(rij.volgende(16_000)?.tekst).toBe('laag');
});

test('nieuwer nieuws vervangt wat nog wacht en verlopen nieuws valt weg', () => {
  const rij = maakWachtrij();
  rij.meld(bericht('5 minuten', { onderwerp: 'rit:1' }), 0);
  rij.meld(bericht('10 minuten', { onderwerp: 'rit:1' }), 0);
  rij.meld(bericht('voorbij', { tot: 500 }), 0);
  expect(rij.aantal()).toBe(2);
  expect(rij.volgende(1000)?.tekst).toBe('10 minuten');
  rij.klaar(1000);
  expect(rij.volgende(20_000)).toBeNull();
  expect(rij.meld(bericht('te laat', { tot: 500 }), 1000)).toBe(false);
});

test('een oplopende vertraging klinkt niet elke minuut', () => {
  const rij = maakWachtrij();
  rij.meld(bericht('5 minuten', { onderwerp: 'rit:1' }), 0);
  rij.volgende(0);
  rij.klaar(0);
  expect(rij.meld(bericht('6 minuten', { onderwerp: 'rit:1' }), MIN)).toBe(false);
  expect(rij.meld(bericht('valt uit', { onderwerp: 'rit:1', belang: 5 }), MIN)).toBe(true);
  expect(rij.meld(bericht('7 minuten', { onderwerp: 'rit:1' }), 2 * MIN)).toBe(true);
});

test('de rij loopt niet vol', () => {
  const rij = maakWachtrij();
  for (let i = 0; i < 20; i++) rij.meld(bericht(`b${i}`), 0);
  expect(rij.aantal()).toBe(6);
  expect(rij.meld(bericht('onbelangrijk', { belang: 0 }), 0)).toBe(false);
});

function maakProef(zeg: (spraak: string, volume: number, klaar: () => void) => boolean) {
  const rij = maakWachtrij();
  const regels: (Omroepregel | null)[] = [];
  const [gong, stop] = [vi.fn(), vi.fn()];
  const omroeper = maakOmroeper(rij, { spreker: { zeg, stop }, gong, volume: () => 0.5, toon: (regel) => regels.push(regel) });
  return { rij, regels, gong, stop, omroeper };
}

test('gong, stem, en de tekst staat in beeld tot het klaar is', () => {
  let meldKlaar = () => {};
  const { rij, regels, gong, omroeper } = maakProef((_, __, klaar) => {
    meldKlaar = klaar;
    return true;
  });
  rij.meld(bericht('hallo'), 0);
  omroeper.ververs(0);
  expect(gong).toHaveBeenCalledOnce();
  expect(regels).toEqual([{ plek: 'station', tekst: 'hallo' }]);
  omroeper.ververs(2000);
  omroeper.ververs(3000);
  expect(regels).toHaveLength(1);
  meldKlaar();
  omroeper.ververs(3100);
  expect(regels.at(-1)).toBeNull();
  expect(omroeper.bezig()).toBe(false);
});

test('zonder stem lees je de tekst, en een stem die blijft hangen houdt niets op', () => {
  for (const spreekt of [false, true]) {
    const { rij, regels, omroeper } = maakProef(() => spreekt);
    rij.meld(bericht('hallo'), 0);
    for (let ms = 0; ms <= 15_000; ms += 100) omroeper.ververs(ms);
    expect(regels).toEqual([{ plek: 'station', tekst: 'hallo' }, null]);
  }
});

test('kiest een Nederlandse stem en anders geen', () => {
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} });
  const speak = vi.fn();
  const synth = (...talen: string[]) =>
    ({ getVoices: () => talen.map((lang) => ({ lang })), speak, cancel() {} }) as unknown as SpeechSynthesis;
  expect(maakSpreker(synth('en-US')).zeg('hoi', 1, () => {}, 'station')).toBe(false);
  expect(maakSpreker(synth('nl-NL')).zeg('hoi', 0, () => {}, 'station')).toBe(false);
  expect(speak).not.toHaveBeenCalled();
  expect(maakSpreker(synth('nl-BE', 'en-US', 'nl-NL')).zeg('hoi', 0.4, () => {}, 'station')).toBe(true);
  expect(speak.mock.calls[0]![0]).toMatchObject({ lang: 'nl-NL', volume: 0.4, text: 'hoi' });
  vi.unstubAllGlobals();
});
