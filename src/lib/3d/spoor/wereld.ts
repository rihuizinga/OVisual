import type { Coordinaat } from '../../../services/ov/types';
import type { Punt } from './spoorpad';

const METER_PER_GRAAD = 111_320;

export type Projectie = (punt: readonly [number, number]) => Punt;

/** Rekent kaartpunten om naar meters rond het station: x is oost, z is zuid. */
export function maakProjectie({ lat, lng }: Coordinaat): Projectie {
  const perLengtegraad = METER_PER_GRAAD * Math.cos((lat * Math.PI) / 180);
  return ([a, b]) => [(b - lng) * perLengtegraad, -(a - lat) * METER_PER_GRAAD];
}

/** Vorm van de aarde (WGS84): straal aan de evenaar in meters, en hoe plat hij is. */
const [AARDSTRAAL_M, PLATHEID] = [6_378_137, 0.00669437999];

/**
 * `maakProjectie` rekent met een ronde aarde. Gebouwen komen in echte meters binnen en staan daardoor steeds verder van de straat:
 * op drie kilometer al ruim zes meter. Hiermee vermenigvuldigd passen ze op de kaart, van west naar oost en van noord naar zuid.
 */
export function kaartschaal(lat: number): { x: number; z: number } {
  const plat = 1 - PLATHEID * Math.sin((lat * Math.PI) / 180) ** 2;
  const perGraad = (AARDSTRAAL_M * Math.PI) / 180;
  return { x: METER_PER_GRAAD / (perGraad / Math.sqrt(plat)), z: METER_PER_GRAAD / ((perGraad * (1 - PLATHEID)) / plat ** 1.5) };
}

/** Omgekeerde van `maakProjectie`. */
export function maakTerugprojectie({ lat, lng }: Coordinaat): (punt: Punt) => Coordinaat {
  const perLengtegraad = METER_PER_GRAAD * Math.cos((lat * Math.PI) / 180);
  return ([x, z]) => ({ lat: lat - z / METER_PER_GRAAD, lng: lng + x / perLengtegraad });
}

export function ligtIn([x, z]: Punt, vlak: readonly Punt[]): boolean {
  let binnen = false;
  for (let i = 0, j = vlak.length - 1; i < vlak.length; j = i++) {
    const [[ax, az], [bx, bz]] = [vlak[i]!, vlak[j]!];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) binnen = !binnen;
  }
  return binnen;
}

export const SPOOR_Y = 0.25;
/** Hoogteverschil tussen twee verdiepingen. */
export const VERDIEPING_M = 6;
export const PERRON_Y = 1.02;
/** Straal van de luchtfoto rond het station. */
export const STRAAL_M = 420;
