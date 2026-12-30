import type { Bedienbaar, Plaats, Stand } from '../../wereld/typen';
import { WAND, PERRON_HOOGTE } from '../loopvlakken';
import type { Deurstaat } from '../deurplekken';
import type { Treinwereld } from '../treinwereld';
import { rolstoelplekBij, waaromNiet } from './rolstoeldeur';

/** Zo ver naast de deur kun je nog kiezen om in of uit te stappen, en hoe ver open hij dan moet zijn. */
const [BEREIK_M, OPEN] = [2.2, 0.95];
/** Afstand tot het midden van de trein, op het perron en op het balkon. */
const [BUITEN_M, BINNEN_M] = [WAND + 0.9, 0.5];

export interface Instapwens {
  trein: Treinwereld;
  naam: string;
  ikBinnen: boolean;
  /** Mag je nu nog instappen? Uitstappen mag altijd als er een deur open is. */
  instappen: boolean;
  /** Zit de speler in een rolstoel? Dan kan het alleen bij een deur met een rolstoelplek. */
  inRolstoel?: boolean;
  /** Waarom niemand nu mee kan; dat staat er dan in plaats van de knop. */
  dicht?: string | null;
  /** Laat de speler ergens heen lopen. */
  loop: (doel: Stand) => void;
}

/**
 * De dichtstbijzijnde open deur, met een plek erbuiten en erbinnen. Niet de deur van de conducteur.
 * Met `straks` telt een deur die nog open moet ook mee: daar kun je alvast heen lopen. Met `inRolstoel` tellen alleen deuren waar
 * je met een rolstoel in kunt, en is de plek erbinnen de rolstoelplek.
 */
export function dichtsteDeur(trein: Treinwereld, ik: Plaats, straks = false, inRolstoel = false) {
  const { kant } = trein;
  if (!kant) return null;
  const ver = ({ x, z }: Plaats) => Math.hypot(x - ik.x, z - ik.z);
  const bruikbaar = ({ groep, stand, beweging, plaats }: Deurstaat) =>
    groep === 'gewoon' && beweging !== 'sluit' && (straks || stand >= OPEN) && (!inRolstoel || rolstoelplekBij(trein, plaats) !== null);
  const open = trein.deurstaten().filter(bruikbaar);
  const deur = open.sort((a, b) => ver(a.plaats) - ver(b.plaats))[0];
  if (!deur) return null;
  const { langs, hoogte } = trein.naarTrein(deur.plaats);
  // In de trein kijkt hoek 0 naar links en een halve draai naar rechts.
  const [erin, eruit] = kant === 1 ? [0, Math.PI] : [Math.PI, 0];
  const plek = (opzij: number, y: number, hoek: number): Stand =>
    ({ ...trein.naarWereld({ langs, opzij: kant * opzij, hoogte: y }), hoek: trein.hoekInWereld(langs, hoek) });
  const binnen = (inRolstoel && rolstoelplekBij(trein, deur.plaats)) || plek(BINNEN_M, hoogte, eruit);
  return { id: deur.id, plaats: deur.plaats, buiten: plek(BUITEN_M, PERRON_HOOGTE, erin), binnen };
}

/** Eén knop voor de trein: "Instappen" bij de deur buiten, "Uitstappen" bij de deur binnen. Null als er geen deur dichtbij is. */
export function instapknop({ trein, naam, ikBinnen, instappen, inRolstoel, dicht, loop }: Instapwens, ik: Plaats): Bedienbaar | null {
  const deur = ikBinnen || instappen ? dichtsteDeur(trein, ik) : null;
  if (!deur) return null;
  const plek = inRolstoel ? rolstoelplekBij(trein, deur.plaats) : null;
  const [hier, daar] = ikBinnen ? [deur.binnen, deur.buiten] : [deur.buiten, plek ?? deur.binnen];
  const teSmal = inRolstoel && !plek ? waaromNiet(trein) : null;
  const kanNiet = ikBinnen ? null : dicht ?? teSmal;
  if (Math.hypot(hier.x - ik.x, hier.z - ik.z) > BEREIK_M || Math.abs(hier.y - ik.y) > 1) return null;
  const wat = ikBinnen ? { id: 'uitstappen', naam: 'Uitstappen' } : { id: 'instappen', naam: 'Instappen' };
  return {
    id: `${deur.id}-${wat.id}`, naam, bereik: BEREIK_M,
    plek: () => ({ ...deur.plaats, y: deur.plaats.y + 1.2 }),
    handelingen: () => (kanNiet ? [] : [{ ...wat, doe: () => loop(daar) }]),
    ...(kanNiet && { reden: () => kanNiet }),
  };
}
