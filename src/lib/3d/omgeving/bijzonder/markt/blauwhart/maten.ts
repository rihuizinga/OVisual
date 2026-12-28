import type { Coordinaat } from '@/services/ov/types';

/**
 * Het Blauwe Hart van Marcel Smink (1998), op de ronde plek aan het eind van de Oude Langendijk. Plek: midden van het ronde eiland op
 * de landelijke kaart (BGT). Vorm, kleur en maten zijn geschat van foto's op Mapillary.
 */
export const PLEK: Coordinaat = { lat: 52.0118738, lng: 4.3605932 };
/** De twee bollen staan naast elkaar als je vanaf de Oude Langendijk komt. */
export const KIJKT_NAAR = 230;

/** Eén helft van het hart is een scheef ei; de andere helft is het spiegelbeeld. Maten in meters. */
export const EI = { x: 0.42, y: 1.27, lang: 1.27, breed: 0.88, diep: 0.86, scheef: 0.42 } as const;
/** Ruimte die je ervan houdt, naar opzij en naar voren. */
export const VOET = { x: 1.4, z: 0.9, hoog: 2.6 } as const;
