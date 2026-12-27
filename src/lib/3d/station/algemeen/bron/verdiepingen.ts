import type { Coordinaat, Plattegrond } from '@/services/ov/types';
import type { Punt } from '../../../spoor/spoorpad';
import { maakProjectie } from '../../../spoor/wereld';

/** Het deel van een station waar het spoor boven de straat ligt, in meters vanaf het stationspunt: x oost, z zuid. */
interface Spoorvak {
  /** Hoek in het noordwesten. */
  hoek: Punt;
  /** Eenheidsrichting langs het spoor; dwars erop loopt het vak naar het zuiden. */
  langs: Punt;
  lang: number;
  diep: number;
}

/**
 * Stations waar de kaart het perron verdieping 0 noemt, terwijl het spoor een verdieping boven de straat ligt.
 * Rotterdam: de grote kap over de sporen, gemeten op de hoogtekaart (AHN). Buiten het vak ligt de metro, en die ligt wel onder de straat.
 */
const VERHOOGD: Record<string, Spoorvak | undefined> = {
  RTD: { hoek: [-154.1, -46.2], langs: [0.9485, -0.3167], lang: 248, diep: 158.5 },
};

type Looppad = NonNullable<Plattegrond['paden']>[number];

function maakInVak({ hoek: [hx, hz], langs: [lx, lz], lang, diep }: Spoorvak, station: Coordinaat) {
  const naar = maakProjectie(station);
  return (lat: number, lng: number): boolean => {
    const [x, z] = naar([lat, lng]);
    const [dx, dz] = [x - hx, z - hz];
    const [langs, dwars] = [dx * lx + dz * lz, dz * lx - dx * lz];
    return langs >= 0 && langs <= lang && dwars >= 0 && dwars <= diep;
  };
}

/** Geeft het station een nummering waarin 0 echt de straat is; de passage onder het spoor komt daarmee op straathoogte. */
export function nummerVanafStraat(plattegrond: Plattegrond, code: string): Plattegrond {
  const vak = VERHOOGD[code];
  // Is hij al omgenummerd, dan blijft hij zo.
  if (!vak || (plattegrond.perronniveau ?? 0) !== 0) return plattegrond;
  const inVak = maakInVak(vak, plattegrond.station);
  const punten = ({ soort, punten: oud }: Looppad): Looppad['punten'] => oud.map(([lat, lng, niveau]) => {
    // Op de kaart daalt de straat naar de passage; in het echt is dat vlakke vloer.
    const vlak = soort === 'pad' && !Number.isInteger(niveau) && niveau > -1 && niveau < 0;
    if (vlak) return [lat, lng, 0];
    return [lat, lng, inVak(lat, lng) ? niveau + 1 : niveau];
  });
  return {
    ...plattegrond,
    perronniveau: 1,
    paden: (plattegrond.paden ?? []).map((pad) => ({ ...pad, punten: punten(pad) })),
  };
}
