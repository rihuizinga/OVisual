import type { GeplaatsteStalling, Loopbaar, Rijdbaar } from '../../fiets';
import { isOpenGrond, TRAMOVERSTEEK, type RustigeNavigatie } from '../../navigatie';
import type { Plaats } from '../typen';

const STOEP = 'stoep:';
/** Een smal pad van de kaart ligt soms bovenop de echte straat, en verbindt daar losse stukken stoep. */
const PAD = 'pad:';
/** Net buiten zo'n pad zie je waar het op ligt: op de stoep, of dwars over de weg. */
const NAAST_PAD_M = [2, 3] as const;
const OVERLANGS = Array.from({ length: 4 }, (_, i) => [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)] as const);
/** Zo breed is een fiets, en zoveel ruimte heb je naast je fiets nodig. */
const [WIEL_M, LIJF_M] = [0.12, 0.25];
/** Een route blijft verder van paaltjes en bomen: je stuur moet er ook langs. */
const STUUR_M = 0.45;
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
 * Waar je met de fiets mag komen, uit dezelfde vloeren als waar je loopt. Zelf rijd je overal buiten: over de weg, de stoep, het plein
 * en de trambaan in de straat. In de hal en in de stalling loop je ermee aan de hand. Trappen, perrons en poortjes zijn verboden.
 * Een ander, en een route die voor je gezocht wordt, houdt zich netjes aan rijbaan en fietspad.
 */
export function maakOndergrond({ navigatie, stalling }: Opzet): Record<'rijdbaar' | 'netjes' | 'ruim', Rijdbaar> & { loopbaar: Loopbaar } {
  const opGrond = ({ x, y, z }: Plaats) => RONDOM.every(([dx, dz]) => {
    const naast = { x: x + dx, y, z: z + dz };
    return navigatie.vloerBij(naast) !== null || Boolean(stalling?.rijdbaar(naast));
  });
  const isStoep = (id: string) => id.startsWith(STOEP) || id.startsWith(TRAMOVERSTEEK) || isOpenGrond({ vloer: { id } });
  /** Ligt er aan twee kanten tegenover elkaar weg, dan steekt dit pad over en blijf je zitten. */
  function steektOver({ x, y, z }: Plaats): boolean {
    const isWeg = (dx: number, dz: number) => {
      const vloer = navigatie.vloerBij({ x: x + dx, y, z: z + dz });
      return vloer?.soort === 'straat' && !vloer.id.startsWith(PAD) && !isStoep(vloer.id);
    };
    return NAAST_PAD_M.some((m) => OVERLANGS.some(([dx, dz]) => isWeg(dx * m, dz * m) && isWeg(-dx * m, -dz * m)));
  }
  const opWeg = (vrij: number, netjes: boolean): Rijdbaar => (plek) => {
    const binnen = stalling?.rijdbaar(plek);
    if (binnen) return binnen;
    const vloer = navigatie.vloerBij(plek);
    // Op straat gaat alleen een oversteek even dicht, als er een bus aankomt; al het andere dat dicht kan is een deur.
    const oversteek = vloer?.soort === 'straat' && vloer.open !== undefined;
    if (!vloer || !MET_FIETS.has(vloer.soort) || (vloer.open && !oversteek) || vloer.poort) return null;
    const hoogte = vloer.hoogte(plek.x, plek.z);
    if (navigatie.botst({ x: plek.x, y: hoogte, z: plek.z }, vrij)) return null;
    if (vloer.soort === 'straat' && !opGrond(plek)) return null;
    const opStoep = () => oversteek || isStoep(vloer.id) || (vloer.id.startsWith(PAD) && !steektOver(plek));
    const teVoet = vloer.soort !== 'straat' || (netjes && opStoep());
    return { soort: teVoet ? 'voetgebied' : 'straat', hoogte };
  };
  return {
    rijdbaar: opWeg(WIEL_M, false),
    /** Met de stoep als voetgebied. */
    netjes: opWeg(WIEL_M, true),
    /** Ook netjes, met plaats voor je stuur: om een route te zoeken. */
    ruim: opWeg(STUUR_M, true),
    loopbaar(plek) {
      const vloer = navigatie.vloerBij(plek);
      if (!vloer || GEEN_STAP.has(vloer.soort)) return null;
      const hier = { x: plek.x, y: vloer.hoogte(plek.x, plek.z), z: plek.z };
      return navigatie.botst(hier, LIJF_M) ? null : hier;
    },
  };
}
