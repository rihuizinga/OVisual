import type { Haltetrein } from '../../trein/halte/haltetrein';
import type { Plaats, Stand } from '../../wereld/typen';
import { groepVan } from '../gang/gezelschap';
import { ver } from '../plek/meten';
import { leesDeuren, rondDeur } from '../trein/deuren';
import { isOpen } from '../trein/meerijden';
import type { Perronopzet } from '../trein/perrondienst';
import type { Reiziger } from '../typen';
import { zetNeer } from './neerzetten';
import type { Vervagen } from './vervagen';

/** Zo lang blijft iemand na het uitstappen nog staan. */
const [BLIJFT_SEC, BLIJFT_LANGER_SEC] = [25, 40];
/** Zo dicht bij jou of een ander verschijnt er niemand. */
const RUIMTE_M = 0.7;

interface Vertrekt {
  r: Reiziger;
  wie: number;
  nog: number;
}

/** Laat mensen in de trein vervagen en op het perron verschijnen, en na een tijdje verdwijnen. */
export function maakUitstappen({ mensen, wereld: { navigatie, plekken }, toeval, ik, bijWeg }: Perronopzet, vervagen: Vervagen) {
  const uitgestapt = new Set<Vertrekt>();
  const vrij = (plek: Plaats) => ver(ik(), plek) > RUIMTE_M && mensen().every(({ loper }) => ver(loper.plek, plek) > RUIMTE_M);

  /** Een plek op het perron, bij de deur waar iemand uit komt. */
  function plekBuiten({ rit }: Reiziger): Stand | null {
    const deur = leesDeuren(rit!.halte).find(({ id }) => id === rit!.deur);
    if (!deur) return null;
    const plaatsen = rondDeur(rit!.halte, deur);
    return plaatsen.uitloop(navigatie, vrij) ?? plaatsen.ernaast(navigatie, vrij);
  }

  /** Geeft waar als er iemand aan de beurt was. */
  function stapUit(halte: Haltetrein): boolean {
    const r = mensen().find((een) => een.rit?.halte === halte && een.rit.wil === 'eruit' && !vervagen.bezig(een));
    if (!r) return false;
    vervagen.wissel(r, () => {
      const plek = isOpen(halte) && plekBuiten(r);
      if (!plek) return;
      plekken.neem(r.nr, plek);
      zetNeer(r, plek, { naam: 'staat even stil', gebied: '', doel: plek, duur: Infinity, gebaren: ['staan', 'kijken', 'telefoon'] });
      r.rit = null;
      uitgestapt.add({ r, wie: r.wie, nog: BLIJFT_SEC + toeval() * BLIJFT_LANGER_SEC });
    });
    return true;
  }

  /** Wie is uitgestapt, gaat na een tijdje naar huis; zolang jij ermee praat niet. */
  function ruimOp(sec: number) {
    for (const een of uitgestapt) {
      const { r, wie } = een;
      if (!r.aanwezig || r.wie !== wie) uitgestapt.delete(een);
      else if (!groepVan(r).some(({ aandacht }) => aandacht)) een.nog -= sec;
      if (een.nog > 0 || !uitgestapt.has(een) || vervagen.bezig(r)) continue;
      uitgestapt.delete(een);
      if (r.gezelschap) r.gezelschap = null;
      vervagen.wissel(r, () => bijWeg(r));
    }
  }

  return { stapUit, ruimOp };
}
