import centrum from '@/services/omgeving/kaarten/DT-centrum.json';
import noord from '@/services/omgeving/kaarten/DT-noord.json';
import dichtbij from '@/services/omgeving/kaarten/DT.json';
import type { Haltevertrek, Plattegrond } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import { pakUit, type IngepakteGrond } from '../../../wegen/inpakken';
import { STIL, type Stuur } from '../../wereld/bediening';
import { bouwStationsplaats, type Stationsplaats } from '../../wereld/plaats/stationsplaats';
import { maakSpeler } from '../../wereld/speler';
import type { Plaats } from '../../wereld/typen';
import { naarBus } from '../binnen/ligging';
import { BUSSTATION_DELFT } from '../halte/delft';
import { bushaltes, bushindernissen, busvloeren } from '../halte/indeling';
import { maakBusstelsel } from '../stelsel';
import { tramhaltes } from '../tram/halte';
import type { RijdendeBus } from './bus';
import { maakVloot } from './vloot';

/** Alleen voor tests: het echte Delft met bussen, trams en een speler, zonder beeld. */
const plattegrond = dichtbij.plattegrond as unknown as Plattegrond;
const [grond, ver] = [dichtbij, centrum].map((een) => pakUit(een.grond as unknown as IngepakteGrond)) as [Grond, Grond];
export const station: Stationsplaats = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
station.straat.leg({ wegdelen: [...grond.wegdelen, ...ver.wegdelen], terrein: [...grond.terrein, ...ver.terrein] });
// Net als in de app: eerst de straat rond het station, dan de kaart van de stad.
const [PRINSENHOF, NOORDEINDE] = [{ x: -212, y: 0, z: -580 }, { x: -330, y: 0, z: -1080 }];
const kent = (plek: Plaats) => station.straat.weg(plek) === 'klaar';
async function wachtTot(klaar: () => boolean) {
  for (let i = 0; i < 20_000 && !klaar(); i++) {
    station.straat.ververs(maakSpeler(station.begin));
    await new Promise((verder) => setTimeout(verder, 0));
  }
}
await wachtTot(() => kent(PRINSENHOF));

/** Legt de straten bij Noordeinde erbij, of haalt ze weer weg. */
export async function zetNoordeinde(aan: boolean) {
  station.straat.aanbouw.zet(aan ? { ...pakUit(noord.grond as unknown as IngepakteGrond), paden: noord.paden as Grond['paden'] } : null);
  await wachtTot(() => kent(NOORDEINDE) === aan);
  return kent(NOORDEINDE);
}
export const { straat, navigatie: straatnavigatie } = station;

export const NU = Date.parse('2026-12-28T10:00:00Z');
const SEC = 1 / 20;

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
function maakStad(metKaart: boolean, { mensen, fietsers }: Record<'mensen' | 'fietsers', { houding: Plaats }[]>, berichten: string[]) {
  const stelsel = maakBusstelsel(BUSSTATION_DELFT.midden, BUSSTATION_DELFT.vooruit, station.midden);
  const vloeren = busvloeren(BUSSTATION_DELFT, stelsel, (een) => vloot.vrij(een));
  const trams = tramhaltes(BUSSTATION_DELFT, station.midden);
  const delen = [{ kaart: BUSSTATION_DELFT, stelsel }, ...trams];
  const { navigatie } = station;
  const haalWeg = navigatie.voegToe({
    vloeren: [...vloeren, ...trams.flatMap((een) => busvloeren(een.kaart, een.stelsel))],
    hindernissen: delen.flatMap((een) => bushindernissen(een.kaart, een.stelsel)),
  });
  const vloot = maakVloot({
    fietsers: () => fietsers, kaart: BUSSTATION_DELFT, stelsel, navigatie, kent: (plek) => metKaart && station.straat.weg(plek) === 'klaar',
    oversteken: vloeren.filter(({ wachtbaar }) => wachtbaar),
    mensen: () => mensen, bijBus: () => {}, speel: () => {}, bijBericht: (tekst) => berichten.push(tekst),
  });
  function opruimen() {
    vloot.opruimen();
    haalWeg();
  }
  return { vloot, opruimen };
}

/** Een stad met bussen, trams en één speler, zonder beeld. `elke` ziet elk beeld. */
export function speel(
  vertrekken: Haltevertrek[], letter = 'H', metKaart = true, mensen: { houding: Plaats }[] = [], fietsers: { houding: Plaats }[] = [],
) {
  const berichten: string[] = [];
  const { vloot, opruimen } = maakStad(metKaart, { mensen, fietsers }, berichten);
  vloot.zetVertrekken(vertrekken);
  const { wacht } = haltes().find((een) => een.letter === letter)!;
  const speler = maakSpeler(wacht);
  let [t, na]: [number, (() => void) | null] = [0, null];
  /** Hoe lang één beeld echt duurt. De wereld zelf zet per beeld hooguit een tiende seconde. */
  let duur = SEC;
  vloot.zetLoper((plek, naam, klaar) => {
    if (speler.bezig() === 'zitten') speler.staOp();
    const route = vloot.navigatie.route(speler.stand(), plek);
    if (!route) return void berichten.push(`geen weg naar ${naam}`);
    speler.volg(route);
    na = klaar;
  });
  function beeld(stuur: Stuur = STIL, kijk = 0) {
    const sec = Math.min(0.1, duur);
    station.straat.ververs(speler);
    const mee = vloot.ververs(sec, NU + t * 1000, speler.stand(), { x: 0, y: -900, z: 0 });
    if (mee) speler.gaMee(mee.plaats, mee.draai);
    speler.ververs(sec, stuur, kijk, 5, { navigatie: vloot.navigatie, liften: [], landing: () => null, zweefhoogte: 45 });
    if (na && !speler.onderweg()) {
      const klaar = na;
      na = null;
      klaar();
    }
    t += duur;
  }
  return {
    vloot, speler, berichten, beeld, tijd: () => t,
    /** Een trage telefoon: elk beeld duurt zo lang. */
    zetTraag: (sec: number) => void (duur = sec),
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
