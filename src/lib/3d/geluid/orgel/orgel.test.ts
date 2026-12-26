import { afterEach, beforeEach, expect, test } from 'vitest';
import { piek, rms } from '../klank/dsp';
import { maakKlank } from '../klank/voorraad';
import { maakGeluid } from '../maakGeluid';
import { maakNepAudio } from '../nepAudio';
import { hertz } from '../piano/snaar';
import { orgelstand, PAUZE_S, zettingVan } from './orgelstand';
import { orgelklanken, plekOpFront } from './orgelstem';
import { AANSPRAAK_S, pijpklank, pijptoon } from './pijp';
import { WIJSJES } from './wijsjes';

const HIER = { x: 0, y: 0, z: 0 };
const RATE = 24_000;

test('elk wijsje klopt met zijn akkoorden, duurt ongeveer een minuut en noemt zijn bron', () => {
  WIJSJES.forEach(({ naam, bron, tempo }, nr) => {
    const { noten, tellen } = zettingVan(nr);
    expect((tellen * 60) / tempo, naam).toBeGreaterThan(45);
    expect((tellen * 60) / tempo, naam).toBeLessThan(75);
    expect(bron.length).toBeGreaterThan(5);
    expect(noten.every(({ tel, duur }) => tel >= 0 && duur > 0 && tel < tellen)).toBe(true);
  });
});

test('alle pijpen samen blijven klein, klinken en klippen niet', () => {
  let bytes = 0;
  for (const naam of orgelklanken()) {
    const golf = maakKlank(naam);
    bytes += golf.byteLength;
    expect(golf.every(Number.isFinite), naam).toBe(true);
    expect(piek(golf), naam).toBeLessThan(0.96);
    expect(rms(golf), naam).toBeGreaterThan(0.01);
  }
  expect(bytes).toBeLessThan(2.5 * 1024 * 1024);
});

test('een pijp klinkt zuiver en zijn rondje loopt zonder tik door', () => {
  for (const nr of [6, 9, 12]) {
    const golf = pijpklank(RATE, 'zang', nr);
    const rondje = golf.subarray(Math.round(AANSPRAAK_S * RATE));
    let stap = 0;
    for (let i = 1; i < rondje.length; i++) stap = Math.max(stap, Math.abs(rondje[i]! - rondje[i - 1]!));
    expect(Math.abs(rondje[0]! - rondje.at(-1)!)).toBeLessThanOrEqual(stap);
    const slagen = (hertz(pijptoon('zang', nr)) * rondje.length) / RATE;
    expect(Math.abs(slagen - Math.round(slagen))).toBeLessThan(0.05);
  }
});

test('na elk wijsje is het even stil, en daarna komt het volgende', () => {
  const { tellen, tempo } = zettingVan(0);
  const duur = (tellen * 60) / tempo;
  expect(orgelstand(1)).toEqual({ wijsje: 0, speelt: true, maat: tempo / 60 });
  expect(orgelstand(duur + PAUZE_S / 2).speelt).toBe(false);
  expect(orgelstand(duur + PAUZE_S + 0.5)).toMatchObject({ wijsje: 1, speelt: true });
});

test('links en rechts zijn van wie ervoor staat', () => {
  // De voorkant kijkt naar het noorden, dus jij kijkt naar het zuiden: jouw rechterhand wijst naar het westen.
  expect(plekOpFront(HIER, 0, 2).x).toBeCloseTo(-2);
  expect(plekOpFront(HIER, Math.PI / 2, 2).z).toBeCloseTo(-2);
});

let [nep, geluid, sec]: [ReturnType<typeof maakNepAudio>, ReturnType<typeof maakGeluid>, number] = [] as never;
beforeEach(() => {
  localStorage.clear();
  nep = maakNepAudio();
  sec = 0;
  geluid = maakGeluid({ maakContext: () => nep.ctx, spreker: { zeg: () => false, stop: () => {} } });
  geluid.start();
});
afterEach(() => geluid.opruimen());

/** Laat de tijd lopen en geeft hoeveel tonen er begonnen. */
function speel(duur: number, ik = HIER, stap = 0.05): number {
  const was = nep.bronnen.length;
  for (let t = 0; t < duur; t += stap) {
    nep.verder(stap);
    sec += stap;
    geluid.ververs(stap, ik);
  }
  return nep.bronnen.length - was;
}
const orgel = (plek = { x: 0, y: 0, z: -5 }) => geluid.voegOrgelToe({
  plek, speelt: () => orgelstand(sec).speelt, maat: () => orgelstand(sec).maat, wijsje: () => orgelstand(sec).wijsje,
});
/** De nagemaakte geluidskaart rekent hoogstens een klank per beeld uit. */
const warmOp = () => speel(4);

test('speelt elke noot één keer op zijn plaats, ook als de beelden hakkelen', () => {
  orgel();
  warmOp();
  const [van, begin] = [nep.bronnen.length, sec];
  for (const stap of [0.016, 0.2, 0.05, 0.3, 0.016, 0.1]) speel(1, HIER, stap);
  const { noten, tempo } = zettingVan(0);
  const [eerste, laatste] = [((begin + 0.4) * tempo) / 60, ((sec + 0.4) * tempo) / 60];
  const verwacht = noten.filter(({ tel }) => tel >= eerste && tel < laatste).length;
  const gespeeld = nep.bronnen.slice(van);
  expect(Math.abs(gespeeld.length - verwacht)).toBeLessThanOrEqual(6);
  expect(gespeeld.every(({ begin: op }) => op >= 0)).toBe(true);
});

test('zwijgt als je ver weg bent, als het geluid uit staat en als het orgel weg is', () => {
  const weg = orgel();
  warmOp();
  expect(speel(2)).toBeGreaterThan(10);
  const ver = { x: 0, y: 0, z: 90 };
  speel(0.1, ver);
  const stil = speel(2, ver);
  expect(stil).toBeLessThan(3);
  geluid.instellingen.zetStil(true);
  // Dan staat ook de klok van de geluidskaart stil.
  const voor = nep.bronnen.length;
  for (let i = 0; i < 40; i++) geluid.ververs(0.05, HIER);
  expect(nep.bronnen.length - voor).toBe(0);
  geluid.instellingen.zetStil(false);
  speel(1);
  weg();
  speel(0.1);
  expect(speel(2)).toBeLessThan(3);
});
