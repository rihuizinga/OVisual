import { expect, test } from 'vitest';
import { STIL } from '../bediening';
import type { Kijker } from '../spel/kijker';
import { maakSpeler, type Spelerwereld } from '../speler';
import type { Navigatie, Plaats, Stand } from '../typen';
import { BEGIN_M, kijkhoek } from '../zoom';
import { maakLanding } from './landing';
import { AANVLUCHTEN, kiesAanvlucht, landingsbeeld, RECHT_OMLAAG, type Aanvlucht } from './landingsbaan';

const PLEK: Stand = { x: 12, y: 0.4, z: -30, hoek: 2.5 };

function opzet(mag = true, beeldenPerSec = 20) {
  let klok = 0;
  let zoom = BEGIN_M;
  const kijk = { hoek: PLEK.hoek, helling: 0.16 };
  const kijker = { kijk, zoom: () => zoom, zetZoom: (nieuw: number) => void (zoom = nieuw), las() {}, richtLicht() {} };
  const speler = maakSpeler(PLEK);
  const landing = maakLanding({ kijker: kijker as unknown as Kijker, speler }, () => mag, () => klok);
  const navigatie = { vloerBij: () => null, stap: (van) => van } as Partial<Navigatie> as Navigatie;
  const wereld: Spelerwereld = { navigatie, landing: landing.onder, zweefhoogte: 45 };
  /** Seconden tot je staat. */
  function land(hoogstens = 20): number {
    for (let sec = 0; sec < hoogstens; sec += 0.05) {
      landing.ververs(0.05);
      klok += 1000 / beeldenPerSec;
      if (!landing.bezig()) return sec;
      speler.ververs(0.05, STIL, kijk.hoek, zoom, wereld);
    }
    return Infinity;
  }
  return { landing, speler, kijk, land, zoom: () => zoom };
}

const afstand = ({ x, z }: Plaats) => Math.hypot(x - PLEK.x, z - PLEK.z);
const baan = (aanvlucht: Aanvlucht) => Array.from({ length: 41 }, (_, i) => landingsbeeld(i / 40, PLEK, aanvlucht));

test('je draait om je beginplek heen en komt nooit weer omhoog', () => {
  const beelden = baan(AANVLUCHTEN[0]!);
  const hoogtes = beelden.map(({ plek }) => plek.y);
  expect(hoogtes[0]).toBeGreaterThan(300);
  expect(hoogtes).toEqual([...hoogtes].sort((a, b) => b - a));
  expect(Math.abs(beelden[0]!.hoek - PLEK.hoek)).toBeGreaterThan(Math.PI);
  expect(Math.max(...beelden.map(({ plek }) => afstand(plek)))).toBeGreaterThan(100);
  expect(beelden.at(-1)!.plek).toEqual({ x: PLEK.x, y: PLEK.y, z: PLEK.z });
  expect(beelden.at(-1)).toMatchObject({ hoek: PLEK.hoek, zoom: BEGIN_M });
});

test('onderweg kijk je naar je beginplek en niet over een dak heen: je hangt dus nooit boven een ander gebouw in beeld', () => {
  for (const { plek, hoek, zoom, helling } of baan(AANVLUCHTEN[0]!)) {
    const hoog = plek.y - PLEK.y;
    if (hoog < 15 || afstand(plek) < hoog * 0.5) continue;
    // Waar je blik de grond raakt, gerekend vanaf de plek onder je.
    const raakt = hoog / Math.tan(kijkhoek(zoom, helling));
    expect(raakt).toBeLessThan(afstand(plek) + 1);
    expect(plek.x + Math.sin(hoek) * afstand(plek)).toBeCloseTo(PLEK.x);
    expect(plek.z - Math.cos(hoek) * afstand(plek)).toBeCloseTo(PLEK.z);
  }
});

test('staat er een gebouw in de weg, dan kom je steiler aan of recht omlaag', () => {
  const langsMuur = (ver: number) => (lijn: readonly Plaats[]) => lijn.every((punt) => punt.y > 20 || afstand(punt) < ver);
  expect(kiesAanvlucht(PLEK, () => true)).toBe(AANVLUCHTEN[0]);
  expect(kiesAanvlucht(PLEK, langsMuur(10)).schuin).toBeLessThan(AANVLUCHTEN[0]!.schuin);
  expect(kiesAanvlucht(PLEK, langsMuur(1))).toBe(RECHT_OMLAAG);
});

test('je landt binnen vijf tellen precies op je beginplek, met je gezicht de goede kant op', () => {
  const { landing, speler, land, zoom } = opzet();
  landing.hang();
  expect(speler.stand().y).toBeGreaterThan(300);
  landing.daal();
  expect(land()).toBeLessThan(5);
  expect(speler.bezig()).toBe('lopen');
  const stand = speler.stand();
  for (const as of ['x', 'y', 'z', 'hoek'] as const) expect(stand[as]).toBeCloseTo(PLEK[as]);
  expect(zoom()).toBeCloseTo(BEGIN_M);
});

test('achter het laadscherm blijf je hangen', () => {
  const { landing, land } = opzet();
  landing.hang();
  expect(land(12)).toBe(Infinity);
});

test('een tik laat je sneller landen, en daarna doet een tik weer gewoon wat hij deed', () => {
  const { landing, speler, land } = opzet();
  landing.hang();
  landing.daal();
  expect(landing.haast()).toBe(true);
  expect(land()).toBeLessThan(3);
  expect(speler.stand().y).toBeCloseTo(PLEK.y);
  expect(landing.haast()).toBe(false);
});

test('ga je halverwege weg, dan sta je meteen op je plek', () => {
  const { landing, speler, land, kijk } = opzet();
  landing.hang();
  landing.daal();
  land(2);
  landing.maakAf();
  expect(speler.stand()).toMatchObject(PLEK);
  expect(kijk.hoek).toBe(PLEK.hoek);
  expect(landing.bezig()).toBe(false);
});

test('wie om weinig beweging vraagt, begint gewoon op de grond', () => {
  const { landing, speler } = opzet(false);
  landing.hang();
  expect(landing.bezig()).toBe(false);
  expect(speler.stand()).toMatchObject(PLEK);
});

test('op een trage telefoon duurt de landing niet langer', () => {
  const { landing, land } = opzet(true, 3);
  landing.hang();
  landing.daal();
  // `land` telt 0,05 seconde per beeld; bij 3 beelden per seconde is een beeld 0,33 seconde.
  expect((land() / 0.05) / 3).toBeLessThan(6);
});

test('zolang je daalt, hoort de straat bij je beginplek te liggen en niet onder je bocht door de lucht', () => {
  const { landing, speler, land } = opzet();
  expect([landing.doel(), landing.daalt()]).toEqual([null, false]);
  landing.hang();
  expect(landing.daalt()).toBe(false);
  landing.daal();
  expect(landing.daalt()).toBe(true);
  expect(land(1.8)).toBe(Infinity);
  expect(afstand(speler.stand())).toBeGreaterThan(20);
  expect(landing.doel()).toMatchObject(PLEK);
  land();
  expect([landing.doel(), landing.daalt()]).toEqual([null, false]);
});
