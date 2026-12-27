import type { Vloersteen } from '../../materiaal/soorten';
import type { Punt } from '../../spoor/spoorpad';

/** Deel van een stuk grond met een eigen vloer. De kaart kent de grens niet, een foto wel. */
export interface Vloerzone extends Pick<Gronddeel, 'soort' | 'kleur' | 'richting'> {
  /** Bolle vorm; wat buiten het stuk grond valt telt niet. */
  vlak: readonly Punt[];
}

/** Stuk grond uit de Basisregistratie Grootschalige Topografie, met de vloer die erbij hoort. Plekken in meters rond het midden. */
export interface Gronddeel {
  soort: Vloersteen;
  /** Stoep, groen en erf liggen een stoeprand hoger dan de rijbaan; water ligt diep. */
  peil: Peil;
  /** Eerst de buitenrand, daarna de gaten. */
  ringen: Punt[][];
  /** Kleur in lineair licht, als we die precies kennen; anders komt de tint van de luchtfoto. */
  kleur?: readonly [rood: number, groen: number, blauw: number];
  /** Hoe het patroon ligt, als cosinus en sinus. Zonder dit volgt het de lange zijden. */
  richting?: readonly [cosinus: number, sinus: number];
  zones?: readonly Vloerzone[];
  /** Alleen bij water: meters onder de straat, als dat anders is dan gewoonlijk. */
  diepte?: number;
  /** Ligt boven een ander stuk grond, zoals een brug over de gracht. */
  brug?: true;
  /**
   * Binnen een vierkant van twee keer zoveel meter rond het midden wordt dit ergens anders getekend: overal bij een brug met een eigen
   * dek, en tot de rand van de stationskaart bij een gracht die daarvandaan komt. Het telt wel mee voor wat eraan grenst.
   */
  elders?: number;
}

/** Een stuk dat op de rand van de kaart begint, mag zo ver doorlopen: het volgende stuk kaart sluit daar pas op aan. */
export const DOORLOOP_M = 300;

/** `voet` is de plek van een gebouw: het 3D-gebouw staat er niet altijd precies op, dus er ligt een vloer onder. */
export type Peil = 'hoog' | 'voet' | 'laag' | 'water';

/**
 * De stoep ligt op straathoogte 0, want daar lopen mensen; de rijbaan ligt een stoeprand lager.
 * Het water ligt in Delft op 0,4 meter onder NAP en de kades van de Oude Delft gemiddeld op 1,2 meter erboven (AHN).
 */
export const PEILHOOGTE: Record<Peil, number> = { hoog: 0, voet: -0.03, laag: -0.08, water: -1.6 };

/** Platte getallenrijen, zodat ze zonder kopiëren tussen achtergrond en beeld kunnen. */
export interface Grondvorm {
  plekken: Float32Array;
  /** Richting van het patroon, als cosinus en sinus per hoekpunt. */
  richting: Float32Array;
  /** Tint per hoekpunt ten opzichte van de gewone kleur: 0 tot 255, met 128 als ongewijzigd. */
  verf: Uint8Array;
  index: Uint32Array;
}

/** Bruggen liggen een haar hoger, zodat ze niet door de oever heen flikkeren. */
export const BRUG_HOGER = 0.006;

/** Op welke hoogte dit stuk grond ligt, in meters ten opzichte van de stoep. */
export const hoogteVan = ({ peil, brug, diepte }: Pick<Gronddeel, 'peil' | 'brug' | 'diepte'>) =>
  (peil === 'water' && diepte ? -diepte : PEILHOOGTE[peil]) + (brug ? BRUG_HOGER : 0);

/** Iets kleins dat in de straat ligt, op een plek uit de kaart. */
export interface Inleg {
  soort: 'kolk' | 'putdeksel' | 'boomspiegel';
  plek: Punt;
}
