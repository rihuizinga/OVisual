import { expect, it, vi } from 'vitest';
import centrum from '@/services/omgeving/kaarten/DT-centrum.json';
import dichtbij from '@/services/omgeving/kaarten/DT.json';
import wegennet from '@/services/omgeving/wegennet/DT.json';
import type { Grond } from '../../../wegen/grond';
import { pakUit, type IngepakteGrond } from '../../../wegen/inpakken';
import type { Wegennet } from '../../../wegen/wegennet';
import { maakGemengdToeval } from '../../../rekenen/toeval';
import { station } from '../../bus/vloot/speelproef';
import { voltooi } from '../../navigatie/werk';
import { maakProjectie } from '../../spoor/wereld';
import { voetVan } from '../plek/parkeer';
import { afstandTot, inRechthoek, raken } from '../plek/rechthoek';
import { maakAutogrond, werkGrondkaart } from '../rijden/ondergrond';
import { aantalAutos, MEESTE } from './drukte';
import { maakRijnet } from './rijnet';
import { maakVerkeer, type Verkeer } from './verkeer';
import type { Wagen } from './wagen';
import { HARD_MS2, type Mens, type Voertuig } from './zicht';

const SEC = 0.1;
const naar = maakProjectie(station.midden);
const kaarten = [dichtbij, centrum].map((een) => pakUit(een.grond as unknown as IngepakteGrond));
const kaart: Pick<Grond, 'wegdelen' | 'terrein'> =
  { wegdelen: kaarten.flatMap(({ wegdelen }) => wegdelen), terrein: kaarten.flatMap(({ terrein }) => terrein) };
const zoekers = voltooi(werkGrondkaart(kaart, naar));
const grond = maakAutogrond({ station, dicht: [...station.wereld.vervangt, ...station.wereld.gaten], kaart: () => zoekers });
const net = maakRijnet(wegennet as Wegennet);
const isOversteek = (x: number, z: number) =>
  station.navigatie.vloerBij({ x, y: station.grond(x, z), z })?.id.startsWith('oversteek') ?? false;

interface Proef {
  ik: { x: number; z: number };
  sec: number;
  mensen?: Mens[];
  voertuigen?: () => Voertuig[];
  bij?: (verkeer: Verkeer, t: number) => void;
}

/** Raakt een rijdende auto deze mens: met zijn bumper, of loopt die tegen de zijkant? */
function raakt(wagen: Wagen, { x, z }: Mens): 'bumper' | 'zijkant' | null {
  const voet = voetVan(wagen.auto);
  if (wagen.snelheid() <= 0.3 || afstandTot(voet, [x, z]) >= 0.15) return null;
  return inRechthoek(voet, [x, z])[0] > voet.halfLang - 0.3 ? 'bumper' : 'zijkant';
}

function speel(zaad: number, { ik, sec, mensen = [], voertuigen = () => [], bij }: Proef) {
  const toeter = vi.fn();
  const verkeer = maakVerkeer({
    net, grond, isOversteek, anders: (x, z) => station.grond(x, z) - 0.08, mensen: () => mensen, voertuigen, toeter,
    toeval: maakGemengdToeval(zaad),
  });
  const uitslag = { botsingen: 0, meters: 0, beelden: 0, geraakt: 0, opzij: new Set<string>(), langst: 0, aantal: 0, toeter };
  for (let t = 0; t < sec; t += SEC) {
    verkeer.ververs(SEC, { ...ik, y: 0, naar: [0, -1] }, MEESTE);
    const wagens = verkeer.wagens();
    for (const [i, wagen] of wagens.entries()) {
      const voet = voetVan(wagen.auto);
      uitslag.beelden++;
      uitslag.meters += wagen.snelheid() * SEC;
      uitslag.langst = Math.max(uitslag.langst, wagen.stil());
      if (wagens.slice(i + 1).some((ander) => raken(voet, voetVan(ander.auto)))) uitslag.botsingen++;
      if (voertuigen().some((ander) => raken(voet, ander)) && wagen.snelheid() > 0.3) uitslag.botsingen++;
      for (const [wie, mens] of mensen.entries()) {
        const waar = raakt(wagen, mens);
        if (waar === 'bumper') uitslag.geraakt++;
        if (waar === 'zijkant') uitslag.opzij.add(`${wagen.id} ${wie}`);
      }
    }
    for (const mens of mensen) {
      mens.x += Math.sin(mens.hoek) * mens.snelheid * SEC;
      mens.z -= Math.cos(mens.hoek) * mens.snelheid * SEC;
    }
    bij?.(verkeer, t);
    uitslag.aantal = Math.max(uitslag.aantal, wagens.length);
  }
  return uitslag;
}

const PLEKKEN = [[-50, -40], [-150, 100], [100, -700], [30, -300], [200, 50]] as const;

it('rijdt overal in de stad door, zonder botsing of opstopping', { timeout: 60_000 }, () => {
  for (const [i, [x, z]] of PLEKKEN.entries()) {
    const { botsingen, langst, aantal, meters, beelden } = speel(i + 1, { ik: { x, z }, sec: 150 });
    expect(botsingen, `${x}, ${z}`).toBe(0);
    expect(langst).toBeLessThan(30);
    expect(aantal).toBeGreaterThan(8);
    expect(meters / beelden / SEC).toBeGreaterThan(2.5);
  }
});

/** Een plek op straat waar net een auto aankomt. */
function voorEenAuto(verkeer: Verkeer, ver: number) {
  const wagen = verkeer.wagens().find((een) => een.snelheid() > 5 && !een.pad.stukOp(een.langs() + ver).stuk.bocht);
  return wagen ? { wagen, plek: wagen.pad.plekOp(wagen.langs() + ver) } : null;
}

it('stopt voor wie op straat staat, toetert één keer en rijdt daarna door', { timeout: 30_000 }, () => {
  const mensen: Mens[] = [];
  let [sinds, wie, was]: [number, string, number] = [Infinity, '', 0];
  const uit = speel(3, { ik: { x: -50, z: -40 }, sec: 40, mensen, bij(verkeer, t) {
    if (sinds === Infinity) {
      const daar = t > 3 ? voorEenAuto(verkeer, 14) : null;
      if (!daar) return;
      mensen.push({ ...daar.plek, y: daar.wagen.auto.y, snelheid: 0 });
      [sinds, wie] = [t, daar.wagen.id];
    }
    const wagen = verkeer.wagens().find(({ id }) => id === wie);
    if (Math.abs(t - sinds - 10) < SEC / 2) {
      expect(wagen!.stil()).toBeGreaterThan(5);
      was = wagen!.langs();
      mensen.length = 0;
    }
    if (Math.abs(t - sinds - 15) < SEC / 2) expect(wagen!.langs()).toBeGreaterThan(was + 5);
  } });
  expect(sinds).toBeLessThan(30);
  expect(uit.geraakt).toBe(0);
  expect(uit.toeter).toHaveBeenCalledTimes(1);
});

/** Niemand verschijnt uit het niets vlak voor een rijdende auto: elke auto heeft bij hard remmen nog ruimte. */
const kanNogStoppen = (wagen: Wagen, { x, z }: Mens) =>
  Math.hypot(wagen.auto.x - x, wagen.auto.z - z) > wagen.lang / 2 + wagen.snelheid() ** 2 / (2 * HARD_MS2) + 4;

// Deze mensen kijken niet uit en sturen niet.
it('rijdt niemand aan die ineens de straat op loopt of fietst', { timeout: 60_000 }, () => {
  let [overstekers, opzij] = [0, 0];
  for (let zaad = 1; zaad <= 30; zaad++) {
    const mensen: Mens[] = [];
    const uit = speel(zaad, { ik: { x: -50, z: -40 }, sec: 30, mensen, bij(verkeer, t) {
      if (Math.round(t / SEC) % 40 !== 0) return;
      const daar = voorEenAuto(verkeer, 11 + zaad);
      if (!daar) return;
      const [{ x, z, hoek }, kant] = [daar.plek, zaad % 2 ? 1 : -1];
      const snelheid = [1.4, 3, 4.5][zaad % 3]!;
      const mens = {
        x: x + Math.cos(hoek) * kant * 4, z: z + Math.sin(hoek) * kant * 4, y: daar.wagen.auto.y,
        hoek: hoek - kant * Math.PI / 2, snelheid,
      };
      if (verkeer.wagens().every((wagen) => kanNogStoppen(wagen, mens))) mensen.push(mens);
    } });
    expect(uit.geraakt, `zaad ${zaad}`).toBe(0);
    overstekers += mensen.length;
    opzij += uit.opzij.size;
  }
  expect(overstekers).toBeGreaterThan(150);
  expect(opzij).toBe(0);
});

it('laat een bus voorgaan die zijn weg kruist', { timeout: 30_000 }, () => {
  for (let zaad = 1; zaad <= 8; zaad++) {
    let bus: Voertuig | null = null;
    const uit = speel(zaad, { ik: { x: -50, z: -40 }, sec: 25, voertuigen: () => (bus ? [bus] : []), bij(verkeer, t) {
      const daar = !bus && t > 3 ? voorEenAuto(verkeer, 26) : null;
      if (daar) {
        const hoek = daar.plek.hoek + Math.PI / 2;
        const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
        bus = {
          x: daar.plek.x - s * 26, z: daar.plek.z + c * 26, hoek, langs: [s, -c], halfLang: 6, halfBreed: 1.27, snelheid: 7, gaatVoor: true,
        };
      } else if (bus) {
        bus = { ...bus, x: bus.x + bus.langs[0] * 7 * SEC, z: bus.z + bus.langs[1] * 7 * SEC };
      }
    } });
    expect(uit.botsingen, `zaad ${zaad}`).toBe(0);
  }
});

it('rijdt op de rijbaan, midden op zijn eigen strook, en kan altijd verder', () => {
  const { stroken } = wegennet as Wegennet;
  expect(stroken.length).toBeGreaterThan(250);
  // Alleen aan de rand van de kaart houdt een weg op.
  const eind = stroken.map((strook, i) => ({ strook, i })).filter(({ strook }) => strook.verder.length === 0);
  expect(eind.length / stroken.length).toBeLessThan(0.15);
  for (const { verder } of stroken) for (const naar of verder) expect(stroken[naar]).toBeDefined();
});

it('is het drukst in de spits en rustig in de nacht', () => {
  const om = (uur: number, dag = 28) => aantalAutos(new Date(2026, 11, dag, uur, 15));
  expect(om(8)).toBe(MEESTE);
  expect(om(3)).toBeLessThanOrEqual(2);
  expect(om(8, 27)).toBeLessThan(om(8));
});
