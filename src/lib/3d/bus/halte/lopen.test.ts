import { expect, test } from 'vitest';
import { STIL } from '../../wereld/bediening';
import { maakPoortgang } from '../../wereld/gebruik/poortgang';
import { leesDelft } from '../../wereld/plaats/delftseStraat';
import { bouwStationsplaats } from '../../wereld/plaats/stationsplaats';
import { maakSpeler } from '../../wereld/speler';
import type { Stand } from '../../wereld/typen';
import { BUSSTATION_DELFT } from './delft';
import { bushaltes, bushindernissen, busvloeren, buszitplekken } from './indeling';
import { metOversteekwacht } from './oversteekwacht';
import { maakBusstelsel } from '../stelsel';

const { plattegrond, ...kaart } = await leesDelft();
const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
const { wereld, navigatie, straat, begin } = station;
const stelsel = maakBusstelsel(BUSSTATION_DELFT.midden, BUSSTATION_DELFT.vooruit, station.midden);
const dicht = new Set<string>();
const vloeren = busvloeren(BUSSTATION_DELFT, stelsel, (letter) => !dicht.has(letter));
navigatie.voegToe({ vloeren, hindernissen: bushindernissen(BUSSTATION_DELFT, stelsel) });
const haltes = bushaltes(BUSSTATION_DELFT, stelsel);

straat.leg(kaart);
const toeschouwer = maakSpeler(begin);
for (let i = 0; i < 1500; i++) {
  straat.ververs(toeschouwer);
  await Promise.resolve();
}

const STAP_S = 0.1;
const WENSEN = { metKaart: true };
const opBaan = ({ x, y, z }: Stand) => navigatie.vloerBij({ x, y, z })?.id.startsWith('busoversteek') ?? false;

/** Loopt met de echte benen; `elke` ziet elke stap. */
function loop(van: Stand, naar: Stand, elke: (stand: Stand, t: number) => void = () => {}): string[] {
  const speler = maakSpeler(van);
  const gang = maakPoortgang({ station: wereld, speler, bijBericht: () => {} });
  const route = navigatie.route(van, naar, WENSEN);
  if (!route) return ['geen weg'];
  speler.volg(route, WENSEN);
  const poorten = metOversteekwacht(gang.poorten, vloeren.filter(({ wachtbaar }) => wachtbaar));
  for (let t = 0; t < 400 && speler.onderweg(); t += STAP_S) {
    speler.ververs(STAP_S, STIL, 0, 5, {
      navigatie, liften: wereld.liften, landing: () => null, zweefhoogte: 45, poorten, magStap: gang.magStap,
    });
    wereld.ververs(STAP_S, speler.stand());
    elke(speler.stand(), t);
  }
  const { x, z } = speler.stand();
  const over = Math.hypot(x - naar.x, z - naar.z);
  return over < 1 ? [] : [`nog ${over.toFixed(1)} m`];
}

test('van het begin en vanaf het spoor naar elk busperron en terug', { timeout: 120_000 }, () => {
  const spoor = wereld.plekken.find(({ soort }) => soort === 'wachtplek')!;
  const mis = haltes.flatMap(({ letter, wacht }) => [begin, spoor].flatMap((van, i) => [
    ...loop(van, wacht).map((fout) => `${i} heen ${letter}: ${fout}`),
    ...loop(wacht, van).map((fout) => `${i} terug ${letter}: ${fout}`),
  ]));
  expect(mis).toEqual([]);
});

test('van elk busperron naar elk ander, en je kunt van het perron af vanaf elke plek waar je past', { timeout: 120_000 }, () => {
  const mis = haltes.flatMap((van) => haltes.filter((naar) => naar !== van)
    .flatMap((naar) => loop(van.wacht, naar.wacht).map((fout) => `${van.letter}-${naar.letter}: ${fout}`)));
  expect(mis).toEqual([]);
  for (const { vlak, id } of vloeren.filter(({ wachtbaar }) => !wachtbaar)) {
    const [xs, zs] = [vlak.map(([x]) => x), vlak.map(([, z]) => z)];
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 1.3) {
      for (let z = Math.min(...zs); z < Math.max(...zs); z += 1.3) {
        const plek = navigatie.vloerBij({ x, y: 0, z })?.id === id ? navigatie.stap({ x, y: 0, z }, 0, 0) : null;
        const vast = plek && navigatie.vloerBij(plek) && navigatie.route(plek, begin, WENSEN) === null;
        if (vast) mis.push(`${id} ${x.toFixed(1)},${z.toFixed(1)}`);
      }
    }
  }
  expect(mis).toEqual([]);
});

test('je komt nergens op de rijbaan, behalve op de oversteek voor de bus langs', () => {
  for (const { neus, letter } of haltes) {
    const [vx, vz] = [Math.sin(stelsel.hoek), -Math.cos(stelsel.hoek)];
    // Van de achterkant tot de voorkant van een bus die er staat.
    for (let terug = 0.2; terug < 10; terug += 0.4) {
      expect(navigatie.vloerBij({ x: neus.x - vx * terug, y: -0.07, z: neus.z - vz * terug }), `${letter} ${terug.toFixed(1)}`).toBeNull();
    }
  }
});

test('komt er een bus, dan wacht je op de stoep en loop je daarna door', () => {
  const [van, naar] = [haltes[5]!.wacht, haltes[0]!.wacht];
  const vrijNa = 60;
  for (const { letter } of haltes) dicht.add(letter);
  let ooitOpBaan = false;
  const fouten = loop(van, naar, (stand, t) => {
    if (t < vrijNa) ooitOpBaan ||= opBaan(stand);
    else dicht.clear();
  });
  expect(ooitOpBaan).toBe(false);
  expect(fouten).toEqual([]);
});

test('elk bankje heeft een plek ervoor waar je staat', () => {
  for (const { x, z, hoek, id } of buszitplekken(BUSSTATION_DELFT, stelsel)) {
    expect(navigatie.vloerBij({ x: x + Math.sin(hoek) * 0.6, y: 0, z: z - Math.cos(hoek) * 0.6 }), id).not.toBeNull();
  }
});
