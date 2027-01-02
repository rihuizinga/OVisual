import type { Bouw } from '@/lib/3d/school/bouw';
import { aula } from './aula';
import { bibliotheek } from './bibliotheek';
import { buitenkant } from './buitenkant';
import { binnenmuren } from './binnenmuren';
import { hallen } from './hallen';
import { kapel } from './kapel';
import { lokalen } from './lokalen';
import { medewerkers } from './medewerkers';
import { plein } from './plein';

/**
 * Het Stanislascollege aan het Westplantsoen op ware grootte. De omtrek komt van de kaart, de indeling van de tekeningen van de
 * verbouwing. x loopt langs de voorgevel naar het westen, z wijst naar het plein; alles in meters vanaf de hoek bij de entree.
 */
export function westplantsoen(b: Bouw) {
  for (const deel of [plein, buitenkant, binnenmuren, hallen, lokalen, medewerkers, bibliotheek, aula, kapel]) deel(b);
}
