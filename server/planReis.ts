import { afstandKm, afstandM } from '../src/lib/afstand.ts';
import type { Coordinaat, Halte, Reis, Vervoersoort } from '../src/services/ov/types.ts';
import { verbeter } from './haltes/typefout.ts';
import { haltesInWijk } from './haltes/wijken.ts';
import { halteWoorden, naamVanHalte, noemtHeleWoorden, plekVanHalte, zoekHaltes } from './haltes/zoekHaltes.ts';
import { planReizen, type Reisverzoek } from './ns/reizen.ts';
import { haalStations, vertaal, zoekStations } from './ns/stations.ts';
import { woorden } from './woorden.ts';
import { planOv, type Plek } from './transitous/plan.ts';

export interface Planverzoek extends Omit<Reisverzoek, 'via'> {
  via: string | null;
  vervoer: Vervoersoort[];
}

/** Verder uit elkaar is de trein bijna altijd sneller dan bus, tram of metro. */
const STREEK_KM = 40;
const BIJ_STATION_M = 500;
const OVERSTAP_WAARD_MIN = 15;
const MAX_HALTES = 7;
const MAX_STATIONS = 4;

/** Stations eerst, tenzij alleen een halte precies zo heet: bij "dam" bedoel je de Dam, niet Hamburg Dammtor. */
export function mengHaltes(tekst: string, stations: Halte[], haltes: Halte[]): Halte[] {
  const gezocht = woorden(tekst);
  const heel = ({ naam }: Halte) => noemtHeleWoorden(gezocht, woorden(naam));
  const begint = ({ naam }: Halte) => woorden(naam).join(' ').startsWith(gezocht.join(' '));
  const eerst = stations.filter((station) => heel(station) || begint(station));
  const rest = stations.filter((station) => !eerst.includes(station));
  return [...eerst, ...haltes.filter(heel), ...rest, ...haltes.filter((halte) => !heel(halte))].slice(0, MAX_HALTES);
}

export async function zoekAlles(tekst: string): Promise<Halte[]> {
  const stations = await haalStations();
  const zoek = (woord: string) =>
    mengHaltes(vertaal(woord), zoekStations(stations, woord).slice(0, MAX_STATIONS), zoekHaltes(woord, MAX_HALTES));
  const gevonden = zoek(tekst);
  if (gevonden.length > 0) return gevonden;
  const inWijk = await haltesInWijk(tekst, MAX_HALTES);
  if (inWijk.length > 0) return inWijk;
  const getypt = woorden(tekst);
  const bekend = halteWoorden(stations.filter(({ land }) => land === 'NL').map(({ namen }) => namen.lang));
  const verbeterd = verbeter(getypt, bekend).join(' ');
  return verbeterd === getypt.join(' ') ? [] : zoek(verbeterd);
}

/** Een code als UT; haltes hebben een plek als naam. */
const isStation = (id: string) => plekVanHalte(id) === null;

async function zoekPlek(id: string): Promise<Plek> {
  const plek = plekVanHalte(id);
  if (plek) return { id, naam: naamVanHalte(id) ?? 'Halte', plek };
  const station = (await haalStations()).find(({ code }) => code === id.toUpperCase());
  if (!station) throw new Error('Onbekend station');
  return { id, naam: station.namen.lang, plek: { lat: station.lat, lng: station.lng } };
}

async function maakStationzoeker() {
  const stations = await haalStations();
  return (plek: Coordinaat) => {
    const [dichtst] = stations
      .filter(({ lat, lng }) => Math.abs(lat - plek.lat) < 0.01 && Math.abs(lng - plek.lng) < 0.01)
      .map(({ code, lat, lng }) => ({ code, afstand: afstandM(plek, { lat, lng }) }))
      .sort((a, b) => a.afstand - b.afstand);
    return dichtst && dichtst.afstand < BIJ_STATION_M ? dichtst.code : null;
  };
}

const vertrek = (reis: Reis) => reis.etappes[0]!.vertrek.verwacht;
const aankomst = (reis: Reis) => reis.etappes.at(-1)!.aankomst.verwacht;

/** Later weg en eerder daar. Eén keer minder overstappen mag wel iets langer duren. */
function isBeter(a: Reis, b: Reis): boolean {
  const nooitSlechter = a.haalbaar && vertrek(a) >= vertrek(b) && aankomst(a) <= aankomst(b);
  const winst = b.duurMinuten - a.duurMinuten;
  return nooitSlechter && winst > (a.overstappen > b.overstappen ? OVERSTAP_WAARD_MIN : 0);
}

/** Laat reizen weg waar je niets aan hebt, op volgorde van vertrek. Vervallen reizen blijven staan, zodat je het weet. */
export function besteReizen(reizen: Reis[]): Reis[] {
  return reizen
    .filter((reis) => !reis.haalbaar || !reizen.some((ander) => isBeter(ander, reis)))
    .sort((a, b) => vertrek(a).localeCompare(vertrek(b)));
}

/** NS weet het meest van treinreizen; daar komen de reizen met ander vervoer bij. */
export function voegSamen(metNs: Reis[], metAlles: Reis[]): Reis[] {
  const extra = metAlles.filter(({ etappes }) => etappes.some(({ soort }) => soort !== 'trein' && soort !== 'lopen'));
  return besteReizen([...metNs, ...extra]);
}

/** NS noemt ook treinen die al weg zijn op het gevraagde moment. */
export function zonderVertrokken(reizen: Reis[], { moment, aankomst: opAankomst }: Pick<Planverzoek, 'moment' | 'aankomst'>): Reis[] {
  const begin = new Date(moment).toISOString();
  return opAankomst ? reizen : reizen.filter((reis) => vertrek(reis) >= begin);
}

/** Null als de trein toch wint en vragen dus geen zin heeft. */
async function planMetAlles(verzoek: Planverzoek, nsKan: boolean): Promise<Reis[] | null> {
  const { via } = verzoek;
  const [van, naar] = await Promise.all([zoekPlek(verzoek.van), zoekPlek(verzoek.naar)]);
  if (nsKan && afstandKm(van.plek, naar.plek) > STREEK_KM) return null;
  return planOv({ ...verzoek, van, naar, via: via ? await zoekPlek(via) : null }, await maakStationzoeker());
}

/** Kiest per reis de bron die er het meest van weet. */
export async function planReis(verzoek: Planverzoek): Promise<Reis[]> {
  const { van, naar, via, vervoer } = verzoek;
  const nsKan = vervoer.includes('trein') && [van, naar, via].every((id) => id === null || isStation(id));
  if (!nsKan) return besteReizen((await planMetAlles(verzoek, false)) ?? []);

  const metNs = planReizen({ ...verzoek, via: via ?? undefined }).then((reizen) => zonderVertrokken(reizen, verzoek));
  if (vervoer.length === 1) return metNs;
  const [ns, alles] = await Promise.allSettled([metNs, planMetAlles(verzoek, true)]);
  // Valt één bron uit, dan is de andere genoeg.
  if (alles.status === 'rejected' || !alles.value) return metNs;
  return ns.status === 'rejected' ? alles.value : voegSamen(ns.value, alles.value);
}
