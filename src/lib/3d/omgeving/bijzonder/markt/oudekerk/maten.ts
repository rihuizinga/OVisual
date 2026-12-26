import type { Coordinaat } from '@/services/ov/types';

/**
 * Oude Kerk, Heilige Geestkerkhof 25, BAG 0503100000022523. Gemeten: omtrek (BAG), en nokken, goten, hoektorens en spits
 * (AHN, 0,5 meter). De top van 75 meter staat bijna twee meter westelijker dan de voet: zo scheef is de toren.
 * Geschat: ramen, nissen, galmgaten en de plek van de klok.
 * Meters vanaf het midden van de voet van de toren: x naar rechts (zuid), z naar de gracht, gezien vanaf de Oude Delft.
 */
export const PLEK: Coordinaat = { lat: 52.012519, lng: 4.3554327 };
export const KIJKT_NAAR = 260.7;

/** Zoveel schuift de toren per meter hoogte naar de gracht. */
export const SCHEEF = 0.0253;
export const ROMP = { half: 6.4, tot: 48 } as const;
export const HOEKTOREN = { plek: 5.5, half: 1.75, van: 43, romp: 52, top: 60.5 } as const;
export const TROMMEL = { half: 3.7, tot: 53.5 } as const;
export const TOP = 75;

export const SCHIP = { links: -7.7, rechts: 6.9, goot: 21.5, nok: [-0.4, 31.5], voor: -6, tot: -67.5 } as const;
/** Zijbeuken met een eigen dak: `binnen` is het dal tegen het schip, `buiten` de buitenmuur met zijn goot. */
export const BEUKEN = [
  { kant: -1, binnen: [-7.7, 13], nok: [-13.2, 21.5], buiten: [-21.4, 11.5], voor: 6, tot: -35.2 },
  { kant: 1, binnen: [6.9, 13], nok: [12, 19], buiten: [16.8, 11.3], voor: 4, tot: -42.5 },
  { kant: -1, binnen: [-7.7, 14], nok: [-13, 21.3], buiten: [-18.2, 13.5], voor: -48.9, tot: -67.5 },
  { kant: 1, binnen: [6.9, 13.5], nok: [10, 17.2], buiten: [13.9, 11.5], voor: -42.5, tot: -60 },
] as const;
export type Beuk = (typeof BEUKEN)[number];
/** Laatgotisch noorderdwarsschip met een bijna plat loden dak, dat tot in het schuine dak van het schip doorloopt. */
export const NOORDARM = { links: -33.3, rechts: -3.2, voor: -35.2, achter: -48.9, goot: 26.6, nok: 27.4 } as const;
/** Korte zuidarm: de topgevel steekt boven de zijbeuk uit. */
export const ZUIDARM = { x: 8, z: -43.2, half: 6.4, goot: 21.5, nok: 31 } as const;
export const DAKRUITER = { x: -0.4, z: -43.2, tot: 38 } as const;
