import { prioSleutel } from '../../logica/prio.ts';
import type { Hoofdcontrole, Tekens } from '../../typen.ts';
import { maakGeheugen } from '../geheugen.ts';
import { GEEN_GITHUB, verseUitslag } from './github.ts';
import { GEEN_SESSIES } from './sessies.ts';

/** Andere tekens dan een verslag, alleen van rollen die in de kamer staan. */
export function leesTekens(hoofdmap: string, rollen: string[], nu: number): { tekens: Tekens; github: Hoofdcontrole | null } {
  const geheugen = maakGeheugen(hoofdmap);
  const github = geheugen.lees('github', GEEN_GITHUB);
  const sessies = geheugen.lees('sessies', GEEN_SESSIES);
  const gevonden = rollen.flatMap((rol) => {
    const sleutel = prioSleutel(rol);
    const [duw, draait] = [github.duwen[sleutel], sessies.rollen[sleutel]];
    return duw || draait ? [{ rol, ...(duw && { duw }), ...(draait && { draait }) }] : [];
  });
  return { tekens: { ...(sessies.tijd && { gezien: sessies.tijd }), rollen: gevonden }, github: verseUitslag(github, nu) };
}
