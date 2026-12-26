import type { GeplaatsteStalling, Loopbaar, Rijdbaar } from '../../fiets';
import { TRAMOVERSTEEK, type RustigeNavigatie } from '../../navigatie';

const STOEP = 'stoep:';
/** Zo breed is een fiets, en zoveel ruimte heb je naast je fiets nodig. */
const [WIEL_M, LIJF_M] = [0.12, 0.25];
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
  return {
    rijdbaar(plek) {
      const binnen = stalling?.rijdbaar(plek);
      if (binnen) return binnen;
      const vloer = navigatie.vloerBij(plek);
      if (!vloer || !MET_FIETS.has(vloer.soort) || vloer.open || vloer.poort) return null;
      const hoogte = vloer.hoogte(plek.x, plek.z);
      if (navigatie.botst({ x: plek.x, y: hoogte, z: plek.z }, WIEL_M)) return null;
      const teVoet = vloer.soort !== 'straat' || vloer.id.startsWith(STOEP) || vloer.id.startsWith(TRAMOVERSTEEK);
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
