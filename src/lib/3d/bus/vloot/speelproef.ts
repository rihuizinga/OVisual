import type { Haltevertrek } from '@/services/ov/types';
import type { Wegdeel } from '../../../wegen/grond';
import { maakTerugprojectie } from '../../spoor/wereld';
import { STIL, type Stuur } from '../../wereld/bediening';
import { leesDelft } from '../../wereld/plaats/delftseStraat';
import { bouwStationsplaats, type Stationsplaats } from '../../wereld/plaats/stationsplaats';
import { maakSpeler } from '../../wereld/speler';
import type { Plaats } from '../../wereld/typen';
import { naarBus, naarWereld } from '../binnen/ligging';
import { BUSSTATION_DELFT } from '../halte/delft';
import { BOLWERKBUURT, haalPrinsenhof, maakHaltestraat, PRINSENHOFBUURT } from '../halte/haltestraat';
import { bushaltes, bushindernissen, busvloeren } from '../halte/indeling';
import { maakBusstelsel } from '../stelsel';
import { tramhaltes } from '../tram/halte';
import type { RijdendeBus } from './bus';
import { maakVloot } from './vloot';

/** Alleen voor tests: het echte station Delft met bussen, trams en een speler, zonder beeld. */
const { plattegrond, ...kaart } = await leesDelft();
const station: Stationsplaats = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
station.straat.leg(kaart);

export const NU = Date.parse('2026-12-28T10:00:00Z');
const SEC = 1 / 20;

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

export const vertrek = (over: number, meer: Partial<Haltevertrek> = {}): Haltevertrek => {
  const tijd = new Date(NU + over * 1000).toISOString();
  return {
    rit: `rit-${over}`, lijn: '61', soort: 'bus', bestemming: 'Rijswijk', vervoerder: 'EBS', kleur: null, perron: 'H',
    gepland: tijd, verwacht: tijd, live: true, vervalt: false, plek: null, ...meer,
  };
};

/** Alle perrons van bus en tram. */
export const haltes = () => [
  ...bushaltes(BUSSTATION_DELFT, maakBusstelsel(BUSSTATION_DELFT.midden, BUSSTATION_DELFT.vooruit, station.midden)),
  ...tramhaltes(BUSSTATION_DELFT, station.midden).flatMap((een) => bushaltes(een.kaart, een.stelsel)),
];

/** Bus- en tramhaltes bij het station, met de stoepen verderop en alles wat rijdt. */
function maakStad(metStoep: boolean, mensen: { houding: Plaats }[], berichten: string[]) {
  const stelsel = maakBusstelsel(BUSSTATION_DELFT.midden, BUSSTATION_DELFT.vooruit, station.midden);
  const vloeren = busvloeren(BUSSTATION_DELFT, stelsel, (een) => vloot.vrij(een));
  const trams = tramhaltes(BUSSTATION_DELFT, station.midden);
  const delen = [{ kaart: BUSSTATION_DELFT, stelsel }, ...trams];
  const { navigatie } = station;
  const haalWeg = navigatie.voegToe({
    vloeren: [...vloeren, ...trams.flatMap((een) => busvloeren(een.kaart, een.stelsel))],
    hindernissen: delen.flatMap((een) => bushindernissen(een.kaart, een.stelsel)),
  });
  const straat = maakHaltestraat(navigatie, plattegrond, BOLWERKBUURT);
  const Prinsenhof = maakHaltestraat(navigatie, plattegrond, PRINSENHOFBUURT, haalPrinsenhof);
  straat.zetKaart({ wegdelen: metStoep ? [stoepBijBolwerk()] : [], terrein: [] });
  const vloot = maakVloot({
    kaart: BUSSTATION_DELFT, stelsel, navigatie, straten: { Bolwerk: straat, Prinsenhof },
    oversteken: vloeren.filter(({ wachtbaar }) => wachtbaar),
    mensen: () => mensen, bijBus: () => {}, speel: () => {}, bijBericht: (tekst) => berichten.push(tekst),
  });
  function opruimen() {
    vloot.opruimen();
    straat.opruimen();
    Prinsenhof.opruimen();
    haalWeg();
  }
  return { vloot, opruimen };
}

/** Een stad met bussen, trams en één speler, zonder beeld. `elke` ziet elk beeld. */
export function speel(vertrekken: Haltevertrek[], letter = 'H', metStoep = true, mensen: { houding: Plaats }[] = []) {
  const berichten: string[] = [];
  const { vloot, opruimen } = maakStad(metStoep, mensen, berichten);
  vloot.zetVertrekken(vertrekken);
  const { wacht } = haltes().find((een) => een.letter === letter)!;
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
    stop: opruimen,
  };
}

export const inBak = ({ stand, soort: { half, lang } }: RijdendeBus, plek: Plaats) => {
  const { x, y, z } = naarBus(stand(), plek);
  return Math.abs(x) < half && z > 0 && z < lang && y > -0.5 && y < 2.5;
};
