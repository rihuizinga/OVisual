import type { Passagier } from '../../trein/reizigers/passagier';
import { maakReiziger } from '../reiziger';
import type { Reiziger } from '../typen';
import { persoonVan } from './wie';

const VOLGENDE = 7_919;

/** In de trein heeft iedereen even tijd: wie op het station liever doorloopt, komt hier niet voor. */
function maakSpreekbaar(r: Reiziger): Reiziger {
  while (persoonVan(r).afstand) r.wie += VOLGENDE;
  return r;
}

const bekend = new WeakMap<Passagier, Reiziger>();

/** Iemand op een treinstoel als reiziger, zodat je er net zo mee praat als op het station. Dezelfde persoon blijft dezelfde. */
export function alsReiziger(passagier: Passagier): Reiziger {
  let r = bekend.get(passagier);
  if (!r) {
    const { nummer, uiterlijk, houding, dienst } = passagier;
    const nieuw = Object.assign(maakReiziger(-1), {
      aanwezig: true, wie: nummer, uiterlijk, houding, zit: 1, gebaar: 'zitten', nog: Infinity, passagier: true, dienst,
    });
    r = maakSpreekbaar(nieuw);
    passagier.aandacht = () => nieuw.aandacht;
    bekend.set(passagier, r);
  }
  const { houding } = passagier;
  r.zit = houding.zit ? 1 : 0;
  Object.assign(r.loper, { plek: passagier.gang, hoek: houding.hoek });
  return r;
}

/** Dezelfde persoon, nu van de trein: praatte je ermee, dan praat je gewoon verder. */
export function wordtPassagier({ wie, aandacht }: Reiziger, passagier: Passagier): Reiziger {
  const r = alsReiziger(passagier);
  return aandacht ? Object.assign(r, { wie, aandacht }) : r;
}
