import type { Tegeluitkomst } from './typen';

/** Stapjes per meter op een vlak: anderhalve centimeter, tot 512 meter ver. De shader deelt hier weer door. */
export const PER_M = 64;
/** Stapjes in de maat van een rand; zo past ook de soort rand erin. */
export const PER_RAND = 128;

/**
 * Een aangeklede tegel in zo weinig mogelijk geheugen. Een telefoon houdt er tientallen vast, dubbel: hier en op de grafische
 * kaart. Daarom krijgt elk getal niet meer precisie dan je kunt zien.
 */
export interface Ingepakt {
  plek: Float32Array;
  /** Vier per hoek; het vierde telt niet. */
  normaal: Int8Array;
  vlak: Int16Array;
  /** Drie randen per hoek, en als vierde het nummer van het gebouw. */
  rand: Uint16Array;
  verf: Uint8Array;
  detail: Uint8Array;
}

const klem = (waarde: number, laagst: number, hoogst: number) => Math.max(laagst, Math.min(hoogst, Math.round(waarde)));

export function pakIn({ plek, normaal, gebouw, vlak, rand, verf, detail }: Tegeluitkomst): Ingepakt {
  const aantal = gebouw.length;
  const uit = { normaal: new Int8Array(aantal * 4), vlak: new Int16Array(aantal * 4), rand: new Uint16Array(aantal * 4) };
  for (let i = 0; i < aantal; i++) {
    for (let k = 0; k < 3; k++) {
      uit.normaal[i * 4 + k] = klem(normaal[i * 3 + k]! * 127, -127, 127);
      uit.rand[i * 4 + k] = klem(rand[i * 3 + k]! * PER_RAND, 0, 65535);
    }
    uit.rand[i * 4 + 3] = gebouw[i]!;
    for (let k = 0; k < 4; k++) uit.vlak[i * 4 + k] = klem(vlak[i * 4 + k]! * PER_M, -32768, 32767);
  }
  return { plek, ...uit, verf, detail };
}
