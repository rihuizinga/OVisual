import type { Toeval } from '@/lib/rekenen/toeval';
import type { Haltetrein } from '../../trein/halte/haltetrein';
import { groepVan } from '../gang/gezelschap';
import { ver } from '../plek/meten';
import type { Zicht } from '../plek/zicht';
import type { Reisdoel, Reiziger } from '../typen';
import type { Stand } from '../../wereld/typen';
import { BALKONPLEKKEN, leesDeuren, rondDeur, type Deur } from './deuren';
import { houVast, type Treinrit } from './meerijden';

/** Zoveel mensen stappen er in een drukke spits uit, en zoveel blijven er zitten; schattingen. */
const [EROP_DRUKST, BLIJVEN] = [10, 4];
const PER_DEUR = 3;
/** Naast wie al in de trein zit, laten we liefst een stoel vrij. */
const RUIM_M = 1;

interface Opzet {
  zetNeer: (plek: Stand, reisdoel: Reisdoel, spoor: string, ruimte: number) => Reiziger | null;
  zicht: Zicht;
  toeval: Toeval;
  /** Hoe druk het nu is, van 0 tot 1. */
  druk: () => number;
  /** Hoeveel mensen er nog bij kunnen. */
  ruimte: () => number;
}

export const nieuweRit = (halte: Haltetrein, deur: string, wil: Treinrit['wil']): Treinrit =>
  ({ halte, deur, wil, fase: 'wacht', weg: null, daarna: null, stoel: null, mee: null });

/** Zet mensen in een trein die nog uit beeld is: ze staan al bij de deur, of blijven zitten. */
export function maakAankomst({ zetNeer, zicht, toeval, druk, ruimte }: Opzet) {
  function stapUit(halte: Haltetrein, deuren: readonly Deur[]) {
    const vol = new Map<string, number>();
    let nog = Math.min(ruimte(), Math.max(1, Math.round(druk() * EROP_DRUKST * (0.6 + 0.8 * toeval()))));
    while (nog > 0) {
      const vrij = deuren.filter(({ id }) => (vol.get(id) ?? 0) < PER_DEUR);
      const deur = vrij[Math.floor(toeval() * vrij.length)];
      const plaatsen = deur && rondDeur(halte, deur);
      const eerste = deur && zetNeer(plaatsen!.binnen, 'komt aan', halte.spoor, Math.min(nog, BALKONPLEKKEN - (vol.get(deur.id) ?? 0)));
      if (!eerste) return;
      for (const lid of groepVan(eerste)) {
        const nummer = vol.get(deur.id) ?? 0;
        vol.set(deur.id, nummer + 1);
        nog--;
        const plek = plaatsen!.balkon(nummer);
        const stap = { naam: 'wacht tot de deur opengaat', gebied: '', doel: plek, duur: Infinity, gebaren: ['staan', 'kijken'] as const };
        Object.assign(lid, { stap, fase: 'is er', nog: Infinity, thuis: plek, rit: nieuweRit(halte, deur.id, 'eruit') });
        Object.assign(lid.loper, { plek: { x: plek.x, y: plek.y, z: plek.z }, hoek: plek.hoek });
        houVast(lid, lid.rit!);
      }
    }
  }

  function blijfZitten(halte: Haltetrein) {
    const bezet: Stand[] = [];
    const { zitplekken } = halte.trein;
    for (let i = Math.min(ruimte(), Math.round(druk() * BLIJVEN)); i > 0 && zitplekken.length > 0; i--) {
      const stoel = zitplekken[Math.floor(toeval() * zitplekken.length)]!;
      if (bezet.some((ander) => ver(ander, stoel) < RUIM_M)) continue;
      const doel = { ...stoel.gang, hoek: stoel.hoek };
      const r = zetNeer(doel, 'komt aan', halte.spoor, 1);
      if (!r) return;
      bezet.push(stoel);
      const stap = { naam: 'zit in de trein', gebied: '', doel, zitje: stoel, duur: Infinity, gebaren: ['zitten', 'telefoon'] as const };
      const gebaar = toeval() < 0.5 ? 'telefoon' : 'zitten';
      Object.assign(r, { stap, fase: 'is er', nog: Infinity, zit: 1, gebaar, gebaarNog: 20, rit: nieuweRit(halte, '', 'blijft') });
      Object.assign(r.loper, { plek: { ...stoel.gang }, hoek: stoel.hoek });
      r.rit!.stoel = stoel.id;
      houVast(r, r.rit!);
    }
  }

  /** Geeft waar als het gelukt is; zie je de trein al, dan komt er niemand meer bij. */
  return (halte: Haltetrein): boolean => {
    const deuren = leesDeuren(halte);
    if (deuren.length === 0 || deuren.some((deur) => zicht(rondDeur(halte, deur).binnen))) return false;
    stapUit(halte, deuren);
    blijfZitten(halte);
    return true;
  };
}
