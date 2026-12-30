import { expect, test } from 'vitest';
import { STIL } from '../../wereld/bediening';
import { maakPoortgang } from '../../wereld/gebruik/poortgang';
import { leesDelft } from '../../wereld/plaats/delftseStraat';
import { bouwStationsplaats } from '../../wereld/plaats/stationsplaats';
import { maakSpeler } from '../../wereld/speler';
import { ligtIn } from '../../spoor/wereld';
import type { Stand } from '../../wereld/typen';
import { BUSSTATION_DELFT } from './delft';
import { bushaltes, bushindernissen, busvloeren, buszitplekken } from './indeling';
import { metOversteekwacht } from './oversteekwacht';
import { maakBusstelsel } from '../stelsel';
import { tramhaltes } from '../tram/halte';
import { SPOORSTUKKEN } from '../tram/weg';

const { plattegrond, ...kaart } = await leesDelft();
const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
const { wereld, navigatie, straat, begin } = station;
const stelsel = maakBusstelsel(BUSSTATION_DELFT.midden, BUSSTATION_DELFT.vooruit, station.midden);
const dicht = new Set<string>();
const vloeren = busvloeren(BUSSTATION_DELFT, stelsel, (id) => !dicht.has(id.slice(-1)));
const trams = tramhaltes(BUSSTATION_DELFT, station.midden);
const tramvloeren = trams.flatMap((een) => busvloeren(een.kaart, een.stelsel));
navigatie.voegToe({
  vloeren: [...vloeren, ...tramvloeren],
  hindernissen: [{ kaart: BUSSTATION_DELFT, stelsel }, ...trams].flatMap((een) => bushindernissen(een.kaart, een.stelsel)),
});
const haltes = bushaltes(BUSSTATION_DELFT, stelsel);
const tramperrons = trams.flatMap((een) => bushaltes(een.kaart, een.stelsel));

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
  const poorten = metOversteekwacht(gang.poorten, [...vloeren.filter(({ wachtbaar }) => wachtbaar), ...SPOORSTUKKEN], {
    vrij: (id) => !dicht.has(id.startsWith('spoor') ? 'spoor' : id.slice(-1)), meerijden: () => false,
  });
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
  for (const { vlak, id } of [...vloeren, ...tramvloeren].filter(({ wachtbaar }) => !wachtbaar)) {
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

test('naar elk tramperron en terug, en je wacht naast het spoor zolang er een tram komt', { timeout: 120_000 }, () => {
  const mis = tramperrons.flatMap(({ letter, wacht }) => [begin, haltes[4]!.wacht].flatMap((van, i) => [
    ...loop(van, wacht).map((fout) => `${i} heen ${letter}: ${fout}`),
    ...loop(wacht, van).map((fout) => `${i} terug ${letter}: ${fout}`),
  ]));
  expect(mis).toEqual([]);
  dicht.add('spoor');
  let ooitOpSpoor = false;
  const fouten = loop(begin, tramperrons[0]!.wacht, ({ x, z }, t) => {
    if (t < 150) ooitOpSpoor ||= SPOORSTUKKEN.some(({ vlak }) => ligtIn([x, z], vlak));
    else dicht.clear();
  });
  expect(ooitOpSpoor).toBe(false);
  expect(fouten).toEqual([]);
});

test('zelf kun je overal tussen de perrons lopen en rijden, en een route neemt de oversteek', () => {
  for (const { neus, letter } of haltes) {
    const [vx, vz] = [Math.sin(stelsel.hoek), -Math.cos(stelsel.hoek)];
    // Van de achterkant tot de voorkant van een bus die er staat.
    for (let terug = 0.2; terug < 10; terug += 0.4) {
      const vloer = navigatie.vloerBij({ x: neus.x - vx * terug, y: -0.07, z: neus.z - vz * terug });
      expect(vloer, `${letter} ${terug.toFixed(1)}`).toMatchObject({ soort: 'straat' });
    }
  }
  // Een route gaat voor de neus van de bus langs, nooit over de plek waar hij stopt.
  const [vx, vz] = [Math.sin(stelsel.hoek), -Math.cos(stelsel.hoek)];
  loop(haltes[5]!.wacht, haltes[0]!.wacht, ({ x, z }) => {
    const id = navigatie.vloerBij({ x, y: 0, z })?.id ?? '';
    const halte = haltes.find(({ letter }) => id === `open:busbaan-${letter}`);
    if (halte) expect((x - halte.neus.x) * vx + (z - halte.neus.z) * vz, id).toBeGreaterThan(-0.3);
  });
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
