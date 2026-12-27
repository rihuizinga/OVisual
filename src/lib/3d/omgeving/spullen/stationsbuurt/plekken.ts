import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn, maakProjectie } from '../../../spoor/wereld';
import type { Ding } from '../plaats';
import { naasteRand } from '../naasteRand';
import type { Spulsoort } from '../typen';

/** Wat de gewone kaart niet kent en we op de luchtfoto's van 2022 tot en met 2025 zien staan. */
export type Buurtsoort = 'betonbank' | 'bolbak' | 'lichtmast' | 'vlag' | 'vlagRood' | 'kadelantaarn';

type LatLng = readonly [lat: number, lng: number];

const PLEIN: readonly LatLng[] = [
  [52.007212, 4.355718], [52.007212, 4.355894], [52.007073, 4.356018], [52.006908, 4.356158], [52.006713, 4.355798], [52.006713, 4.355718],
];
/** De banken staan evenwijdig aan de gevel en kijken het plein op. Twee ervan staan tegen elkaar aan en lijken één lange. */
const BANKEN: readonly LatLng[] = [[52.006953, 4.356031], [52.006921, 4.356057], [52.007123, 4.355905]];
const VLAGGEN: readonly LatLng[] = [[52.0069, 4.356118], [52.00688, 4.356075], [52.006859, 4.356029]];
/** De ene mast staat als lantaarn op de kaart; deze niet. */
const MAST: LatLng = [52.006794, 4.355864];
/** Ronde bakken om de groenblauwe tegels heen. */
const BAKKEN: readonly LatLng[] = [
  [52.00708, 4.356585], [52.007059, 4.35658], [52.007043, 4.356602], [52.007034, 4.356633], [52.007027, 4.356655],
  [52.007025, 4.356684], [52.007025, 4.356716], [52.007034, 4.356742], [52.007043, 4.35677], [52.007043, 4.356809],
  [52.007056, 4.356849], [52.007061, 4.356882], [52.00707, 4.356913], [52.007075, 4.356942], [52.007093, 4.356979],
  [52.007111, 4.356982], [52.007133, 4.356976],
];
/** Langs deze lijn over de westelijke kade staan de gebogen witte lantaarns. */
const KADE: readonly [LatLng, LatLng] = [[52.008484, 4.356193], [52.007345, 4.357227]];
const BIJ_KADE_M = 4;
/** Voorkant naar het westzuidwesten, van de gevel af. */
const VAN_GEVEL = Math.atan2(-0.891, -0.454);

export interface Buurt {
  dingen: readonly Ding[];
  /** Hier staan jonge bomen in perkjes. */
  opPlein: (plek: Punt) => boolean;
  /** De kaart zet hier een gewone bank waar een betonnen staat. */
  vervangt: (plek: Punt, soort: Spulsoort) => boolean;
  /** Geeft een ding van de kaart het model dat hier staat. */
  kies: (ding: Ding) => Ding;
}

/** Alles rond station Delft wat op een vaste plek staat. */
export function kiesBuurt(station: Coordinaat): Buurt {
  const naar = maakProjectie(station);
  const [plein, kade] = [PLEIN.map(naar), KADE.map(naar)];
  const zet = (soort: Buurtsoort, plekken: readonly LatLng[], hoek = VAN_GEVEL) =>
    plekken.map(naar).map(([x, z]): Ding => ({ soort, x, y: 0, z, hoek, hard: true }));
  const opPlein = (plek: Punt) => ligtIn(plek, plein);
  return {
    dingen: [
      ...zet('betonbank', BANKEN), ...zet('bolbak', BAKKEN, 0), ...zet('lichtmast', [MAST]),
      ...zet('vlag', VLAGGEN.filter((_, i) => i !== 1)), ...zet('vlagRood', VLAGGEN.slice(1, 2)),
    ],
    opPlein,
    vervangt: (plek, soort) => soort === 'bank' && opPlein(plek),
    kies(ding) {
      if (ding.soort !== 'lantaarn') return ding;
      const plek: Punt = [ding.x, ding.z];
      if (opPlein(plek)) return { ...ding, soort: 'lichtmast', hoek: VAN_GEVEL };
      return naasteRand(plek, kade, BIJ_KADE_M) ? { ...ding, soort: 'kadelantaarn' } : ding;
    },
  };
}
