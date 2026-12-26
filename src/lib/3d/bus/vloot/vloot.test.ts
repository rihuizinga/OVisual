import { beforeAll, expect, test } from 'vitest';
import type { Haltevertrek, Plattegrond } from '@/services/ov/types';
import type { Wegdeel } from '../../../wegen/grond';
import { maakTerugprojectie } from '../../spoor/wereld';
import { STIL, type Stuur } from '../../wereld/bediening';
import { leesDelft } from '../../wereld/plaats/delftseStraat';
import { bouwStationsplaats, type Stationsplaats } from '../../wereld/plaats/stationsplaats';
import { maakSpeler } from '../../wereld/speler';
import type { Plaats, Stand } from '../../wereld/typen';
import { naarBus, naarWereld } from '../binnen/ligging';
import { BUSSTATION_DELFT } from '../halte/delft';
import { maakHaltestraat } from '../halte/haltestraat';
import { bushaltes, bushindernissen, busvloeren } from '../halte/indeling';
import { ASSEN, HALF, LANG } from '../model/maten';
import { maakBusstelsel } from '../stelsel';
import { maakVloot } from './vloot';

const NU = Date.parse('2026-12-28T10:00:00Z');
const SEC = 1 / 20;
let station: Stationsplaats;
let plattegrond: Plattegrond;

/** Een stukje stoep naast de bus bij halte Bolwerk, zoals de kaart het geeft. */
function stoepBijBolwerk(): Wegdeel {
  const terug = maakTerugprojectie(station.midden);
  const bus = { x: -262.9, y: 0, z: -285.4, hoek: -2.206 };
  const rand = ([[1.5, -5], [5, -5], [5, 14], [1.5, 14], [1.5, -5]] as const).map(([x, z]): [number, number] => {
    const plek = naarWereld(bus, { x, y: 0, z });
    const { lat, lng } = terug([plek.x, plek.z]);
    return [lat, lng];
  });
  return { soort: 'straat', verharding: null, hoogte: 0, functie: 'voetpad', oppervlak: 'tegels', randen: [rand] };
}

beforeAll(async () => {
  const kaart = await leesDelft();
  plattegrond = kaart.plattegrond;
  station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
  station.straat.leg(kaart);
}, 60_000);

const vertrek = (over: number, meer: Partial<Haltevertrek> = {}): Haltevertrek => {
  const tijd = new Date(NU + over * 1000).toISOString();
  return {
    rit: `rit-${over}`, lijn: '61', soort: 'bus', bestemming: 'Rijswijk', vervoerder: 'EBS', kleur: null, perron: 'H',
    gepland: tijd, verwacht: tijd, live: true, vervalt: false, plek: null, ...meer,
  };
};

/** Een stad met bussen en één speler, zonder beeld. `elke` ziet elk beeld. */
function speel(vertrekken: Haltevertrek[], letter = 'H', metStoep = true, mensen: { houding: Plaats }[] = []) {
  const stelsel = maakBusstelsel(BUSSTATION_DELFT.midden, BUSSTATION_DELFT.vooruit, station.midden);
  const vloeren = busvloeren(BUSSTATION_DELFT, stelsel, (een) => vloot.vrij(een));
  const { navigatie } = station;
  const haalWeg = navigatie.voegToe({ vloeren, hindernissen: bushindernissen(BUSSTATION_DELFT, stelsel) });
  const berichten: string[] = [];
  const straat = maakHaltestraat(navigatie, plattegrond);
  straat.zetKaart({ wegdelen: metStoep ? [stoepBijBolwerk()] : [], terrein: [] });
  const vloot = maakVloot({
    kaart: BUSSTATION_DELFT, stelsel, navigatie, straat, oversteken: vloeren.filter(({ wachtbaar }) => wachtbaar),
    mensen: () => mensen, bijBus: () => {}, speel: () => {}, bijBericht: (tekst) => berichten.push(tekst),
  });
  vloot.zetVertrekken(vertrekken);
  const { wacht } = bushaltes(BUSSTATION_DELFT, stelsel).find((een) => een.letter === letter)!;
  const speler = maakSpeler(wacht);
  let [t, na]: [number, (() => void) | null] = [0, null];
  vloot.zetLoper((plek, naam, klaar) => {
    if (speler.bezig() === 'zitten') speler.staOp();
    const route = vloot.navigatie.route(speler.stand(), plek);
    if (!route) return void berichten.push(`geen weg naar ${naam}`);
    speler.volg(route);
    na = klaar;
  });
  function beeld(stuur: Stuur = STIL, kijk = 0) {
    const mee = vloot.ververs(SEC, NU + t * 1000, speler.stand(), { x: 0, y: -900, z: 0 });
    if (mee) speler.gaMee(mee.plaats, mee.draai);
    speler.ververs(SEC, stuur, kijk, 5, { navigatie: vloot.navigatie, liften: [], landing: () => null, zweefhoogte: 45 });
    if (na && !speler.onderweg()) {
      const klaar = na;
      na = null;
      klaar();
    }
    t += SEC;
  }
  return {
    vloot, speler, berichten, beeld, tijd: () => t,
    tot(klaar: () => boolean, hoogstens: number, elke: () => void = () => {}) {
      const eind = t + hoogstens;
      while (!klaar() && t < eind) {
        beeld();
        elke();
      }
      return klaar();
    },
    doe(id: string) {
      const kan = vloot.bedienbaar(speler.stand()).flatMap((ding) => ding.handelingen());
      const wat = kan.find((een) => een.id === id);
      wat?.doe();
      return wat !== undefined;
    },
    stop() {
      vloot.opruimen();
      straat.opruimen();
      haalWeg();
    },
  };
}
const inBak = (bus: Stand, plek: Plaats) => {
  const { x, y, z } = naarBus(bus, plek);
  return Math.abs(x) < HALF && z > 0 && z < LANG && y > -0.5 && y < 2.5;
};

test('wachten, instappen, inchecken, meerijden naar Bolwerk en weer uitstappen', { timeout: 60_000 }, () => {
  const spel = speel([vertrek(80)]);
  const { vloot, speler, berichten } = spel;
  expect(vloot.bussen()).toHaveLength(0);
  expect(spel.tot(() => vloot.bussen()[0]?.open() ?? false, 90)).toBe(true);
  const bus = vloot.bussen()[0]!;
  expect(spel.doe('instappen')).toBe(true);
  expect(spel.tot(() => vloot.binnen() && !speler.onderweg() && berichten.length > 0, 15)).toBe(true);
  expect(berichten).toContain('Je bent ingecheckt. Goede reis!');
  spel.tot(() => false, 4);

  // Ga zitten, sta onderweg op en loop een rondje: je blijft in de bus.
  const stoel = vloot.zitplekken().sort((a, b) =>
    Math.hypot(a.x - speler.stand().x, a.z - speler.stand().z) - Math.hypot(b.x - speler.stand().x, b.z - speler.stand().z))[0]!;
  speler.gaZitten(stoel);
  expect(spel.tot(() => bus.rit.fase === 'rijdt', 60)).toBe(true);
  expect(spel.tijd()).toBeGreaterThanOrEqual(80);
  expect(vloot.waar(true)).toBe('Je zit in bus 61 naar Rijswijk. De volgende halte is Bolwerk.');
  const buiten: number[] = [];
  const kijkMee = () => void (inBak(bus.stand(), speler.stand()) || buiten.push(spel.tijd()));
  spel.tot(() => false, 12, kijkMee);
  speler.staOp();
  for (let i = 0; i < 400; i++) {
    spel.beeld({ opzij: Math.sin(i / 40), vooruit: 1, rennen: false }, i / 50);
    kijkMee();
  }
  expect(spel.tot(() => bus.open(), 150, kijkMee)).toBe(true);
  expect(buiten).toEqual([]);
  expect(berichten.some((tekst) => tekst.startsWith('Halte Bolwerk.'))).toBe(true);

  // Loop naar de deur en stap uit; de bus wacht zolang op je.
  spel.tot(() => false, 40);
  expect(bus.open()).toBe(true);
  const deur = naarBus(bus.stand(), speler.stand()).z < 3.4 ? 1.35 : 5;
  const { x, z } = bus.stand();
  const [s, c] = [Math.sin(bus.stand().hoek), Math.cos(bus.stand().hoek)];
  speler.volg(vloot.navigatie.route(speler.stand(), { x: x + c * 0.35 - s * deur, y: speler.stand().y, z: z + s * 0.35 + c * deur })!);
  spel.tot(() => !speler.onderweg(), 10);
  expect(spel.doe('uitstappen')).toBe(true);
  expect(spel.tot(() => !vloot.binnen() && !speler.onderweg(), 15)).toBe(true);
  expect(berichten).toContain('Je bent uitgecheckt.');
  expect(vloot.navigatie.vloerBij(speler.stand())).not.toBeNull();
  expect(spel.tot(() => vloot.bussen().length === 0, 90)).toBe(true);
  expect(berichten.filter((tekst) => tekst.startsWith('geen weg'))).toEqual([]);
  spel.stop();
});

test('een andere lijn neemt je niet mee, maar wacht tot je weer buiten staat', { timeout: 60_000 }, () => {
  const spel = speel([vertrek(5, { lijn: '69', perron: 'F', bestemming: 'TU Campus' })], 'F');
  const { vloot, speler, berichten } = spel;
  spel.tot(() => vloot.bussen()[0]?.open() ?? false, 10);
  expect(spel.doe('instappen')).toBe(true);
  spel.tot(() => false, 50);
  const bus = vloot.bussen()[0]!;
  expect(bus.rit.fase).toBe('staat');
  expect(berichten.some((tekst) => tekst.includes('nog niet meerijden'))).toBe(true);
  speler.volg(vloot.navigatie.route(speler.stand(), bushaltesVan('F'))!);
  expect(spel.tot(() => bus.rit.fase === 'rijdt', 40)).toBe(true);
  expect(vloot.binnen()).toBe(false);
  spel.stop();
});
const bushaltesVan = (letter: string) =>
  bushaltes(BUSSTATION_DELFT, maakBusstelsel(BUSSTATION_DELFT.midden, BUSSTATION_DELFT.vooruit, station.midden))
    .find((een) => een.letter === letter)!.wacht;

test('zonder stoep bij Bolwerk rijdt de bus niet met je weg, en zegt hij waarom', { timeout: 60_000 }, () => {
  const spel = speel([vertrek(20)], 'H', false);
  spel.tot(() => spel.vloot.bussen()[0]?.open() ?? false, 15);
  expect(spel.doe('instappen')).toBe(true);
  spel.tot(() => false, 40);
  expect(spel.vloot.binnen()).toBe(true);
  expect(spel.vloot.bussen()[0]!.rit.fase).toBe('staat');
  expect(spel.berichten).toContain('De bus wacht nog: de straat bij Bolwerk laadt nog.');
  spel.stop();
});

test('waar je ook staat, een bus rijdt nooit door je heen', { timeout: 60_000 }, () => {
  const spel = speel([vertrek(60), vertrek(75, { lijn: '69', perron: 'F' }), vertrek(90, { lijn: '33', perron: 'G' })]);
  const { vloot, speler } = spel;
  const raak: string[] = [];
  spel.tot(() => vloot.bussen().length > 0, 60);
  let [i, plekken] = [0, 0];
  while (spel.tijd() < 220) {
    // Ga steeds ergens voor of naast een rijdende bus staan, en duw er dan tegenaan.
    const bus = vloot.bussen()[i % Math.max(1, vloot.bussen().length)];
    if (bus && i % 160 === 0) {
      const { weg } = bus.rijweg;
      const { x, z, dx, dz } = weg.plekOp(bus.rit.langs + 8 + (i % 7));
      const opzij = (i % 5) - 2;
      speler.verplaats({ x: x - dz * opzij, y: weg.y, z: z + dx * opzij, hoek: 0 });
      plekken++;
    }
    spel.beeld({ opzij: 0, vooruit: i % 160 > 60 ? 1 : 0, rennen: false }, i / 90);
    for (const een of vloot.bussen()) {
      // Door een open deur mag je er natuurlijk in.
      if (inBak(een.stand(), speler.stand()) && !vloot.binnen() && !een.open()) {
        raak.push(`${spel.tijd().toFixed(1)} ${een.vertrek.lijn} ${een.rit.snel.toFixed(1)}`);
      }
    }
    i++;
  }
  expect(plekken).toBeGreaterThan(10);
  expect(raak).toEqual([]);
  spel.stop();
});

test('de camera komt in de bus niet in de cabine van de chauffeur, en overal elders wel', { timeout: 60_000 }, () => {
  const spel = speel([vertrek(80)]);
  const { vloot, speler } = spel;
  spel.tot(() => vloot.bussen()[0]?.open() ?? false, 90);
  spel.doe('instappen');
  expect(spel.tot(() => vloot.binnen() && !speler.onderweg(), 15)).toBe(true);
  const dicht = (x: number, z: number) => {
    const plek = naarWereld(vloot.bussen()[0]!.stand(), { x, y: 1.9, z });
    return vloot.dicht(plek.x, plek.y, plek.z);
  };
  expect(dicht(-0.7, 1.2)).toBe(true);
  expect(dicht(0.4, 1.2)).toBe(false);
  expect(dicht(0, 4)).toBe(false);
  spel.stop();
});

test('staat er iemand op de weg, dan stopt de bus er op tijd voor en rijdt daarna door', { timeout: 60_000 }, () => {
  const mensen: { houding: Plaats }[] = [];
  const spel = speel([vertrek(5)], 'H', true, mensen);
  const { vloot } = spel;
  expect(spel.tot(() => (vloot.bussen()[0]?.rit.stop ?? 0) > 0, 60)).toBe(true);
  const bus = vloot.bussen()[0]!;
  spel.tot(() => bus.rit.snel > 6, 40);
  const { weg } = bus.rijweg;
  const { x, z } = weg.plekOp(bus.rit.langs + ASSEN.voor + 20);
  mensen.push({ houding: { x, y: weg.y, z } });
  let dichtst = Infinity;
  const neus = () => void (dichtst = Math.min(dichtst, -naarBus(bus.stand(), { x, y: 0, z }).z));
  spel.tot(() => bus.rit.snel < 0.02, 20, neus);
  expect(bus.rit.snel).toBeLessThan(0.02);
  spel.tot(() => false, 5, neus);
  expect(dichtst).toBeGreaterThan(1.5);
  expect(dichtst).toBeLessThan(6);
  mensen.length = 0;
  expect(spel.tot(() => bus.rit.snel > 3, 20)).toBe(true);
  spel.stop();
});
