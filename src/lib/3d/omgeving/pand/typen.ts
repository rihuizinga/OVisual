import type { Fotobeeld } from '../fotobeeld';
import type { Hoogteligging } from '../straat/hoogte/straathoogte';
import type { Kaartkleur } from './uiterlijk/kaart';

/** Materiaal van een gevel of dak; de grafische kaart leest dezelfde nummers in `glsl/`. */
export const MATERIAAL = {
  baksteen: 0, stuc: 1, beton: 2, glasgevel: 3, metaal: 4, hout: 5, natuursteen: 6, lensglas: 7, spijlen: 8,
  dakpan: 10, vlakkepan: 11, lei: 12, zink: 13, bitumen: 14, grind: 15, sedum: 16, lichtdak: 17, glasdak: 18, trapdak: 19,
} as const;
export type Materiaal = keyof typeof MATERIAAL;

/** Indeling van de ramen; de maten staan in `glsl/ramen.ts`. */
export const RAAM = {
  geen: 0, grachtenpand: 1, statig: 2, jarenDertig: 3, naoorlogs: 4, rijtjeshuis: 5, nieuwbouw: 6, stroken: 7, kantoor: 8,
  glasgevel: 9, kerk: 10, flat: 11, loods: 12, dakkapel: 13, zolder: 14,
} as const;
export type Raam = keyof typeof RAAM;

/** Kozijnkleuren; de tinten staan in `glsl/ramen.ts`. */
export const KOZIJN = { wit: 0, creme: 1, groen: 2, antraciet: 3, grijs: 4, hout: 5, blauw: 6, bruin: 7 } as const;
export type Kozijn = keyof typeof KOZIJN;

export const PLINT = { muur: 0, voordeur: 1, winkel: 2, kantoor: 3, garage: 4 } as const;
export type Plint = keyof typeof PLINT;

/** Hoe een oud raam verdeeld is: kleine ruitjes, een kruiskozijn met luiken, zes ruiten, of een schuifraam met een hele bovenruit. */
export const RAAMVORM = { roeden: 0, kruis: 1, zes: 2, schuif: 3 } as const;
export type Raamvorm = keyof typeof RAAMVORM;

/** Waar de voordeur zit, gezien vanaf de straat. */
export const DEUR = { links: 0, midden: 1, rechts: 2, geen: 3 } as const;
export type Deur = keyof typeof DEUR;

/** Wat er boven de goot staat als de nok naar de straat wijst; `lijst` is een rechte kroonlijst. */
export type Topsoort = 'trap' | 'klok' | 'hals' | 'tuit' | 'punt' | 'lijst';

/** Waar een kleur vandaan komt. Alleen `gemeten` en `kaart` zijn echt; `geschat` mag nooit echt heten. */
export type Herkomst = 'geschat' | 'luchtfoto' | 'kaart' | 'bron';

/** Een dak dat minder dan 17 graden helt is plat: zo flauw blijven dakpannen niet waterdicht. */
export const PLAT_VANAF = 0.956;

export type Kleur = readonly [r: number, g: number, b: number];

/** Wat het Kadaster per gebouw weet, aangevuld met maten uit de vorm. */
export interface Pandgegevens {
  /** Nummer in de Basisregistratie Adressen en Gebouwen. */
  bag: string;
  bouwjaar: number;
  glasdak: boolean;
  /** Hoogste punt en goot, in meters boven de grond. */
  hoogte: number;
  goot: number;
  /** Grondvlak in vierkante meters. */
  grondvlak: number;
  /** Deel van het dak dat schuin is, 0 tot 1. */
  schuin: number;
  x: number;
  z: number;
}

/** Hoe een gebouw eruitziet. Kleuren in gewone (sRGB) waarden van 0 tot 255. */
export interface Pandstijl {
  muur: Kleur;
  muurmateriaal: Materiaal;
  raam: Raam;
  /** Met de hand vastgelegd: dan blijft ook een spitse gevel nooit blind. */
  raamBekend?: boolean;
  kozijn: Kozijn;
  plint: Plint;
  raamvorm: Raamvorm;
  deur: Deur;
  top: Topsoort;
  /** Vast toevalsgetal van 0 tot 255; huizen uit dezelfde rij delen het. */
  zaad: number;
  schuindak: Kleur;
  schuinmateriaal: Materiaal;
  platdak: Kleur;
  platmateriaal: Materiaal;
  herkomst: { muur: Herkomst; dak: Herkomst };
}

/** Iets dat voor de gevel uitsteekt. Alles in meters; de plek is die aan de muur, vanaf het midden van de rechthoek om het gebouw. */
export interface Uitstek {
  soort: 'luifel' | 'balkon' | 'galerij';
  x: number;
  z: number;
  breed: number;
  diep: number;
  /** Gemeten hoogte van het bovenste stuk; 0 als we alleen weten dat het tot de bovenste verdieping gaat. */
  hoog: number;
  /** Kompasrichting waarin het uitsteekt, zoals bij `voor`. */
  kant: number;
}

/** Met de hand of uit de kaart vastgelegde kenmerken; wat ontbreekt, schatten we. */
export interface Pandkenmerk {
  naam?: string;
  muur?: string;
  muurmateriaal?: Materiaal;
  raam?: Raam;
  kozijn?: Kozijn;
  plint?: Plint;
  /** Volgens de BAG zit er wel of juist geen winkel of horeca in; gaat voor onze gok, niet voor `plint`. */
  winkel?: boolean;
  /**
   * Kompasrichtingen van de gevels aan straat: 0 is zuid, 90 oost, -90 west. In de eerste zit de voordeur; een hoekhuis heeft er meer.
   * Gemeten met de BAG en de straten van de BGT.
   */
  voor?: readonly number[];
  /** Zoveel vakken met een raam of deur zitten er naast elkaar in de voorgevel, 1 tot en met 7. */
  ramen?: number;
  raamvorm?: Raamvorm;
  deur?: Deur;
  top?: Topsoort;
  /** Balkons, galerijen en luifels die er echt zijn. Een lege lijst betekent: nagekeken, en niets gevonden. */
  uitstekend?: readonly Uitstek[];
  dak?: string;
  dakmateriaal?: Materiaal;
  /** Lichte banden steen in de baksteen, zoals rond 1900. */
  banden?: boolean;
  /** De vorm van het Kadaster klopt hier niet; een nagebouwde toren komt ervoor in de plaats. */
  weg?: boolean;
  /** Hoogte in meters waarboven de vorm van het Kadaster niet meer klopt, bijvoorbeeld naast een toren. */
  hoogstens?: number;
  /** Staat aan een plein op hoogte nul, ook als de straat aan de andere kant lager ligt. */
  opPlein?: true;
  /** `bron` is een beschrijving of foto die in docs/omgeving.md staat; zonder bron is het `geschat`. */
  herkomst: 'geschat' | 'bron';
}
export type Pandkenmerken = Readonly<Record<string, Pandkenmerk>>;

/** Hier loop je door de muur van een bekend gebouw naar binnen, in meters rond het station. */
export interface Doorgang {
  bag: string;
  x: number;
  z: number;
  breed: number;
  hoog: number;
}

/** Alles wat de rekenaar vooraf over de buurt weet. */
export interface Buurt {
  kenmerken: Pandkenmerken;
  kaart: readonly Kaartkleur[];
  foto: Fotobeeld | null;
  doorgangen?: readonly Doorgang[];
  /** Waar de straat lager ligt. Zonder dit staat elk gebouw op nul. */
  ligging?: Hoogteligging;
}

/** Een tegel zoals die binnenkomt: driehoeken met per hoek een plek, richting en gebouw. */
export interface Tegelvorm {
  /** Meters rond het station, y omhoog. */
  plek: Float32Array;
  index: Uint32Array;
  gebouw: Uint16Array;
  panden: Pick<Pandgegevens, 'bag' | 'bouwjaar' | 'glasdak'>[];
  /** Zet de gebouwen op onze eigen, vlakke straat op hoogte nul. */
  opStraat?: boolean;
}

/** Drie losse hoeken per driehoek; uitleg van de getallen in `glsl/hoekpunt.ts`. */
export interface Tegeluitkomst {
  plek: Float32Array;
  normaal: Float32Array;
  gebouw: Float32Array;
  vlak: Float32Array;
  rand: Float32Array;
  verf: Uint8Array;
  detail: Uint8Array;
}
