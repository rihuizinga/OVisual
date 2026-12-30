import { describe, expect, it } from 'vitest';
import { maakProjectie } from '../../spoor/wereld';
import type { Punt } from '../../spoor/spoorpad';
import type { Wegvlak } from '../../../wegen/wegdelen';
import { vanaf, wielen } from '../rijden/plaats';
import { maakToeval } from '../toeval';
import type { Rijdbaar } from '../typen';
import { volgRijroute, type Routefietser, type Weggebruiker } from '../verkeer/volgRijroute';
import { maakRijvlak } from '../wegen/rijvlak';
import { zoekRijroute } from '../wegen/zoekRijroute';
import kaart from './delft.json';

const SEC = 1 / 20;
const pad: Rijdbaar = ({ x, z }) => (Math.abs(x) < 1.8 && Math.abs(z) < 60 ? { soort: 'fietspad', hoogte: 0 } : null);
const heen: Punt[] = [[0, 50], [0, -50]];
const terug: Punt[] = [[0, -50], [0, 50]];

const punten = (fietser: Routefietser) => [-0.55, 0, 0.55].map((langs) => vanaf(fietser.stand(), langs));
const kortst = (a: Routefietser, b: Routefietser) =>
  Math.min(...punten(a).flatMap((p) => punten(b).map((q) => Math.hypot(p.x - q.x, p.z - q.z))));

function speel(fietsers: Routefietser[], sec: number, rijdbaar: Rijdbaar, ook: Weggebruiker[] = []) {
  let dichtst = Infinity;
  for (let t = 0; t < sec; t += SEC) {
    const actief = fietsers.filter((fietser) => !fietser.klaar());
    for (const fietser of actief) {
      fietser.ververs(SEC, rijdbaar, [...actief.filter((ander) => ander !== fietser).map((ander) => ander.alsWeggebruiker()), ...ook]);
    }
    actief.forEach((a, i) => actief.slice(i + 1).forEach((b) => void (dichtst = Math.min(dichtst, kortst(a, b)))));
  }
  return dichtst;
}

describe('andere fietsers', () => {
  it('rijden rechts en komen elkaar zonder botsing voorbij', () => {
    const fietsers = [
      volgRijroute(heen), volgRijroute(terug), volgRijroute(heen, { begin: 8, tempo: 3 }), volgRijroute(terug, { begin: 6, tempo: 5 }),
    ];
    expect(speel(fietsers, 6, pad)).toBeGreaterThan(0.4);
    expect(fietsers[0]!.stand().x).toBeGreaterThan(0.2);
    expect(fietsers[1]!.stand().x).toBeLessThan(-0.2);
    expect(speel(fietsers, 60, pad)).toBeGreaterThan(0.4);
    expect(fietsers.every((fietser) => fietser.klaar())).toBe(true);
  });

  it('stoppen voor een voetganger midden op het pad en rijden daarna door', () => {
    const fietser = volgRijroute(heen);
    const voetganger: Weggebruiker = { plek: { x: 0.6, y: 0, z: 20 }, soort: 'voetganger' };
    let dichtst = Infinity;
    for (let t = 0; t < 15; t += SEC) {
      const { x, z } = fietser.ververs(SEC, pad, [voetganger]);
      dichtst = Math.min(dichtst, Math.hypot(x - 0.6, z - 20));
    }
    expect(dichtst).toBeGreaterThan(0.8);
    speel([fietser], 40, pad);
    expect(fietser.klaar()).toBe(true);
  });

  it('rijden met z’n vijftienen door Delft zonder botsen, van de weg te raken of vast te lopen', () => {
    const rijvlak = maakRijvlak({ wegen: kaart.wegen as unknown as Wegvlak[], naarMeters: maakProjectie(kaart.station), straal: 340 });
    const toeval = maakToeval(7);
    const eindpunten: Punt[] = [[77, -40], [-52, 0], [-35, 160], [-119, -270], [150, 130], [-52, -100], [20, 60]];
    const routes = eindpunten
      .flatMap((van) => eindpunten.filter((naar) => naar !== van).map((naar) => zoekRijroute(rijvlak, van, naar)))
      .filter((route) => route !== null);
    expect(routes.length).toBeGreaterThan(15);
    const fietsers: Routefietser[] = [];
    for (let i = 0; fietsers.length < 15 && i < 200; i++) {
      const nieuw = volgRijroute(routes[Math.floor(toeval() * routes.length)]!, { begin: 5 + toeval() * 60, tempo: 3.5 + toeval() * 2 });
      if (wielen(nieuw.stand(), rijvlak.rijdbaar) && fietsers.every((ander) => kortst(ander, nieuw) > 2)) fietsers.push(nieuw);
    }
    expect(speel(fietsers, 400, rijvlak.rijdbaar)).toBeGreaterThan(0.4);
    for (const fietser of fietsers) expect(wielen(fietser.stand(), rijvlak.rijdbaar)).not.toBeNull();
    const vast = fietsers.filter((fietser) => !fietser.klaar()).map((fietser) => fietser.stand());
    expect(vast.map(({ x, z }) => [Math.round(x), Math.round(z)])).toEqual([]);
  });
});

it('aan de rand van het zoekvak springt een route niet naar de overkant', () => {
  // Twee straten langs de randen, met niets ertussen: ze raken elkaar alleen in de lijst van vakken.
  const soort = (x: number, z: number) => (Math.abs(x) > 14 && Math.abs(z) < 40 ? ('straat' as const) : null);
  expect(zoekRijroute({ soort, straal: 20 }, [-17, 5], [-17, -15])).not.toBeNull();
  expect(zoekRijroute({ soort, straal: 20 }, [-17, 0], [17, 0])).toBeNull();
});

it('blijf je midden op de weg staan, dan wacht een fietser even en rijdt er dan zonder je te raken omheen', () => {
  const weg = ({ x }: { x: number }) => (Math.abs(x) < 1.5 ? { hoogte: 0, soort: 'straat' as const } : null);
  for (const x of [0, 0.6, -0.6]) {
    const fietser = volgRijroute([[0, 30], [0, -30]]);
    let [t, dichtst, traagst] = [0, Infinity, Infinity];
    for (; t < 40 && fietser.stand().z > -4; t += 0.05) {
      const nu = fietser.ververs(0.05, weg, [{ plek: { x, y: 0, z: 0 }, hoek: 0, snelheid: 0, soort: 'speler' }]);
      dichtst = Math.min(dichtst, Math.hypot(nu.x - x, nu.z));
      if (t > 3) traagst = Math.min(traagst, nu.snelheid);
    }
    expect(t).toBeLessThan(30);
    expect(traagst).toBeLessThan(0.25);
    expect(dichtst).toBeGreaterThan(0.7);
  }
});

it('ligt de volgende rit achter hem, dan draait hij zijn fiets om en rijdt terug', () => {
  const weg = ({ x }: { x: number }) => (Math.abs(x) < 1.5 ? { hoogte: 0, soort: 'straat' as const } : null);
  const fietser = volgRijroute([[0, 20], [0, 0]]);
  for (let t = 0; t < 20 && !fietser.klaar(); t += 0.05) fietser.ververs(0.05, weg, []);
  fietser.rijdDoor([[0, 0], [0, 40]]);
  let vorig = fietser.stand().hoek;
  for (let t = 0; t < 10; t += 0.05) {
    const { hoek } = fietser.ververs(0.05, weg, []);
    expect(Math.abs(Math.atan2(Math.sin(hoek - vorig), Math.cos(hoek - vorig)))).toBeLessThan(0.25);
    vorig = hoek;
  }
  expect(fietser.stand().z).toBeGreaterThan(12);
});
