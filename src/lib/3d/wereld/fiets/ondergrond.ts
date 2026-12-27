import type { GeplaatsteStalling, Loopbaar, Rijdbaar } from '../../fiets';
import { TRAMOVERSTEEK, type RustigeNavigatie } from '../../navigatie';
import type { Plaats } from '../typen';

const STOEP = 'stoep:';
/** Zo breed is een fiets, en zoveel ruimte heb je naast je fiets nodig. */
const [WIEL_M, LIJF_M] = [0.12, 0.25];
/** Zover blijf je buiten van een rand, zoals die van een brug: daar staat niet altijd een leuning. */
const RAND_M = 0.3;
const RONDOM = [[RAND_M, 0], [-RAND_M, 0], [0, RAND_M], [0, -RAND_M]] as const;
/** Door een poortje, over een trap of op een perron gaat je fiets niet mee. */
const MET_FIETS = new Set(['straat', 'hal', 'gang']);
/** Hier zet je geen voet neer vanaf een fiets. */
const GEEN_STAP = new Set(['trap', 'roltrap', 'trein', 'lift']);

interface Opzet {
  navigatie: Pick<RustigeNavigatie, 'vloerBij' | 'botst'>;
  stalling: Pick<GeplaatsteStalling, 'rijdbaar'> | null;
}

/**
 * Waar je met de fiets mag komen, uit dezelfde vloeren als waar je loopt: rijden op rijbaan en fietspad, op de stoep, over de
 * trambaan, in de hal en in de stalling loop je ermee aan de hand. Trappen, perrons en poortjes zijn verboden.
 */
export function maakOndergrond({ navigatie, stalling }: Opzet): { rijdbaar: Rijdbaar; loopbaar: Loopbaar } {
  const opGrond = ({ x, y, z }: Plaats) => RONDOM.every(([dx, dz]) => {
    const naast = { x: x + dx, y, z: z + dz };
    return navigatie.vloerBij(naast) !== null || Boolean(stalling?.rijdbaar(naast));
  });
  return {
    rijdbaar(plek) {
      const binnen = stalling?.rijdbaar(plek);
      if (binnen) return binnen;
      const vloer = navigatie.vloerBij(plek);
      // Op straat gaat alleen een oversteek even dicht, als er een bus aankomt; al het andere dat dicht kan is een deur.
      const oversteek = vloer?.soort === 'straat' && vloer.open !== undefined;
      if (!vloer || !MET_FIETS.has(vloer.soort) || (vloer.open && !oversteek) || vloer.poort) return null;
      const hoogte = vloer.hoogte(plek.x, plek.z);
      if (navigatie.botst({ x: plek.x, y: hoogte, z: plek.z }, WIEL_M)) return null;
      if (vloer.soort === 'straat' && !opGrond(plek)) return null;
      const teVoet = vloer.soort !== 'straat' || oversteek || vloer.id.startsWith(STOEP) || vloer.id.startsWith(TRAMOVERSTEEK);
      return { soort: teVoet ? 'voetgebied' : 'straat', hoogte };
    },
    loopbaar(plek) {
      const vloer = navigatie.vloerBij(plek);
      if (!vloer || GEEN_STAP.has(vloer.soort)) return null;
      const hier = { x: plek.x, y: vloer.hoogte(plek.x, plek.z), z: plek.z };
      return navigatie.botst(hier, LIJF_M) ? null : hier;
    },
  };
}
