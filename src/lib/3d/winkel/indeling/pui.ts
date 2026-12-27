import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis } from '../../wereld/typen';
import type { Pui, Sluis, Winkelmaat } from './typen';
import { ZAKEN } from './zaken';

/** Hoe ver achter de voorkant het glas staat: net achter het rolluik. */
export const GLAS_Z = -0.07;
const GLAS_DIK_M = 0.08;
/** Zo breed staat de vouwdeur van een koffiezaak of grill open, vanaf het midden. */
const DEUR_M = 1.5;
/** Smaller past er naast de deur geen ruit meer. */
const MINSTENS_M = { supermarkt: 9, koffie: 8 } as const;
const EETHUIS_M = 6;
/** Een blad van de vouwdeur, en waar de bladen staan als de deur open is, gemeten vanaf de rand van de opening. */
export const BLAD = { breed: 0.62, hoog: 2.3, op: [0.05, 0.13, 0.21] } as const;
/** Zoveel van de opening nemen de gevouwen bladen aan elke kant in. */
export const VOUW_M = 0.26;

/** Een zwart glazen front met een brede vouwdeur, die open staat zolang de winkel open is. */
export function maakPui({ soort, breed }: Winkelmaat, sluis: Sluis | null): Pui | null {
  const eethuis = Boolean(ZAKEN[soort].eten);
  if (soort !== 'supermarkt' && soort !== 'koffie' && !eethuis) return null;
  const minstens = soort === 'supermarkt' || soort === 'koffie' ? MINSTENS_M[soort] : EETHUIS_M;
  if (breed < minstens || (soort === 'supermarkt' && !sluis)) return null;
  const deur = sluis?.half ?? DEUR_M;
  const bloemen = soort === 'supermarkt' ? { x: -deur - 0.85, z: 0.42, breed: 1.1, diep: 0.5, hoog: 0.95 } : null;
  return { deur, bloemen };
}

const blok = (x0: number, x1: number, z0: number, z1: number, tot: number): Hindernis => {
  const vlak: Punt[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  return { vlak, van: 0, tot };
};

/** Het vaste glas en de gevouwen deuren. */
export function puiHindernissen({ breed, hoog }: Winkelmaat, pui: Pui | null): Hindernis[] {
  if (!pui) return [];
  const [voor, achter] = [GLAS_Z + GLAS_DIK_M / 2, GLAS_Z - GLAS_DIK_M / 2];
  return [-1, 1].flatMap((kant) => {
    const van = (a: number, b: number) => [Math.min(kant * a, kant * b), Math.max(kant * a, kant * b)] as const;
    return [
      blok(...van(pui.deur, breed / 2), voor, achter, hoog),
      blok(...van(pui.deur - VOUW_M, pui.deur), voor, achter - BLAD.breed, BLAD.hoog),
    ];
  });
}

/** Wat er alleen staat als de winkel open is: 's avonds gaat het naar binnen. */
export function ervoor({ bloemen }: Pui): Hindernis[] {
  if (!bloemen) return [];
  const { x, z, breed, diep, hoog } = bloemen;
  return [blok(x - breed / 2, x + breed / 2, z + diep / 2, z - diep / 2, hoog)];
}
