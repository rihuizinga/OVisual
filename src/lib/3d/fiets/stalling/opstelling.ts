import type { Punt } from '../../spoor/spoorpad';
import type { Stand } from '../../wereld/typen';

/** Maten van een gewoon etagerek: elke veertig centimeter een fiets, om en om iets hoger zodat de sturen langs elkaar passen. */
export const HART_M = 0.4;
export const REK_DIEP_M = 1.9;
export const GANG_BREED_M = 2.5;
export const BOVEN_M = 1.36;
const VERSPRONGEN_M = 0.17;
const GOOT_M = 0.05;
/** Halve breedte van het hoofdpad. */
export const PAD_M = 1.7;
/** Eerst de balie, de pomp en het poortje; daarna pas rekken. */
export const VOORZONE_M = 6;
export const MODULE_M = REK_DIEP_M * 2 + GANG_BREED_M;
const WAND_M = 0.35;
const ACHTER_M = 0.3;

export interface Rekplek {
  /** Zoals op de bordjes: "B 14", met "boven" erbij voor de bovenste laag. */
  id: string;
  gang: string;
  nummer: number;
  boven: boolean;
  /** Midden tussen de wielen; je kijkt met het voorwiel het rek in. */
  stand: Stand;
  /** Naar welke kant van x het gangpad het dichtst bij een groot pad uitkomt. */
  uitkant: -1 | 1;
}

export interface Rek {
  gang: string;
  /** Kleinste en grootste x van het rek. */
  van: number;
  tot: number;
  /** z van de voorkant (gangpad) en de achterkant. */
  voor: number;
  achter: number;
  aantal: number;
}

export interface Gang {
  letter: string;
  /** Midden van het gangpad. */
  z: number;
  van: number;
  tot: number;
  /** -1 ligt links van het hoofdpad, 1 rechts. */
  kant: -1 | 1;
}

/** Een gang met aan weerszijden een rek, ergens in een zaal. */
export interface Blok {
  letter: string;
  van: number;
  tot: number;
  /** Midden van het gangpad. */
  z: number;
}

export interface Opstelling {
  rekken: Rek[];
  gangen: Gang[];
  plekken: Rekplek[];
}

export interface Maat {
  breed: number;
  diep: number;
  hoog: number;
}

type Uitkant = (rek: Rek, i: number) => -1 | 1;

function plekkenVan(rek: Rek, dubbel: boolean, eerste: number, uitkant: Uitkant): Rekplek[] {
  const erin = Math.sign(rek.achter - rek.voor);
  return Array.from({ length: rek.aantal }, (_, i) => i).flatMap((i) =>
    (dubbel ? [false, true] : [false]).map((boven): Rekplek => {
      const hoger = i % 2 === 1;
      const nummer = eerste + i;
      return {
        id: `${rek.gang} ${nummer}${boven ? ' boven' : ''}`, gang: rek.gang, nummer, boven, uitkant: uitkant(rek, i),
        stand: {
          x: rek.van + (i + 0.5) * HART_M,
          y: GOOT_M + (boven ? BOVEN_M : 0) + (hoger ? VERSPRONGEN_M : 0),
          z: rek.voor + erin * (hoger ? 1.02 : 0.93),
          hoek: erin < 0 ? 0 : Math.PI,
        },
      };
    }),
  );
}

/** Twee rekken tegenover elkaar; de nummers lopen aan de overkant door. */
function zetGang(uit: Opstelling, { letter, van, tot, z }: Blok, dubbel: boolean, uitkant: Uitkant) {
  const aantal = Math.floor((tot - van) / HART_M + 1e-6);
  for (const zijde of [1, -1]) {
    const voor = z + (zijde * GANG_BREED_M) / 2;
    const achter = voor + zijde * (REK_DIEP_M - ACHTER_M / 3);
    const rek: Rek = { gang: letter, van, tot: van + aantal * HART_M, voor, achter, aantal };
    uit.rekken.push(rek);
    uit.plekken.push(...plekkenVan(rek, dubbel, zijde > 0 ? 1 : aantal + 1, uitkant));
  }
}

/** Zet gangen neer op vaste plekken, met aan beide einden een pad. */
export function maakRijen(blokken: readonly Blok[]): Opstelling {
  const uit: Opstelling = { rekken: [], gangen: [], plekken: [] };
  for (const blok of blokken) {
    uit.gangen.push({ ...blok, kant: blok.van + blok.tot < 0 ? -1 : 1 });
    zetGang(uit, blok, true, ({ aantal }, i) => (i < aantal / 2 ? -1 : 1));
  }
  return uit;
}

/** Verdeelt een ruimte in gangen met aan weerszijden een rek. Voorkant op z = 0, naar binnen is negatief. */
export function maakOpstelling({ breed, diep, hoog }: Maat): Opstelling {
  const uit: Opstelling = { rekken: [], gangen: [], plekken: [] };
  const rijen = Math.floor((diep - VOORZONE_M - WAND_M) / MODULE_M);
  const [van, tot] = [PAD_M, breed / 2 - WAND_M];
  const aantal = Math.floor((tot - van) / HART_M);
  if (aantal < 3) return uit;
  const dubbel = hoog >= 2.75;
  for (let rij = 0; rij < rijen; rij++) {
    for (const kant of [-1, 1] as const) {
      const letter = String.fromCharCode(65 + rij * 2 + (kant > 0 ? 1 : 0));
      const z = -(VOORZONE_M + MODULE_M * (rij + 0.5));
      const lengte = aantal * HART_M;
      const [links, rechts] = kant < 0 ? [-van - lengte, -van] : [van, van + lengte];
      uit.gangen.push({ letter, z, van: links, tot: rechts, kant });
      zetGang(uit, { letter, van: links, tot: rechts, z }, dubbel, () => (kant < 0 ? 1 : -1));
    }
  }
  return uit;
}

export const rechthoek = (x1: number, z1: number, x2: number, z2: number): Punt[] => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];

/** Waar je staat om bij een plek te kunnen: in het gangpad, met je gezicht naar het rek. */
export function voorPlek({ stand }: Rekplek, ver = 1.75): Stand {
  return { x: stand.x, y: 0, z: stand.z + Math.cos(stand.hoek) * ver, hoek: stand.hoek };
}
