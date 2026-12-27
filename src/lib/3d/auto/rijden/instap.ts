import type { RustigeNavigatie } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import type { Plaats, Stand } from '../../wereld/typen';
import { MATEN } from '../model/maten';
import type { Geparkeerd } from '../typen';

/** Zo ver naast de deur sta je, en zoveel ruimte heb je nodig. */
const [NAAST_M, LIJF_M] = [0.5, 0.25];
/** Eerst de deur van de bestuurder, dan de andere kant, dan achter en voor de auto. */
const PLEKKEN = [[0.35, -1], [0.35, 1], [-0.9, -1], [-0.9, 1], [1.4, -1], [1.4, 1]] as const;

/** Een plek op de grond, `v` meter vooruit en `r` meter naar rechts van het midden van de auto. */
export const naast = ({ x, z, hoek }: Pick<Stand, 'x' | 'z' | 'hoek'>, v: number, r: number) =>
  ({ x: x + v * Math.sin(hoek) + r * Math.cos(hoek), z: z - v * Math.cos(hoek) + r * Math.sin(hoek) });

type Wereld = { navigatie: Pick<RustigeNavigatie, 'vloerBij' | 'botst'>; grond: (x: number, z: number) => number };

/** Waar je naast de auto kunt staan, met je gezicht naar de auto; null als er nergens plek is. Liefst op de stoep. */
export function zoekStaplek(auto: Pick<Geparkeerd, 'x' | 'z' | 'hoek' | 'soort'>, { navigatie, grond }: Wereld): Stand | null {
  const { breed, lang } = MATEN[auto.soort];
  const kan = (v: number, r: number): (Stand & { stoep: boolean }) | null => {
    const { x, z } = naast(auto, v, r);
    const vloer = navigatie.vloerBij({ x, y: grond(x, z), z });
    if (vloer?.soort !== 'straat') return null;
    const plek: Plaats = { x, y: vloer.hoogte(x, z), z };
    const hoek = Math.atan2(auto.x - x, z - auto.z);
    return navigatie.botst(plek, LIJF_M) ? null : { ...plek, hoek, stoep: vloer.id.startsWith('stoep:') };
  };
  const opzij = PLEKKEN.map(([v, kant]): Punt => [v, kant * (breed / 2 + NAAST_M)]);
  const opties = [...opzij, ...[-1, 1].map((kant): Punt => [kant * (lang / 2 + NAAST_M), 0])].flatMap(([v, r]) => kan(v, r) ?? []);
  const beste = opties.find(({ stoep }) => stoep) ?? opties[0];
  return beste ? { x: beste.x, y: beste.y, z: beste.z, hoek: beste.hoek } : null;
}
