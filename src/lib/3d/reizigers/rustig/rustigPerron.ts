import type { Haltetrein } from '../../trein/halte/haltetrein';
import type { Aanwezige } from '../../trein/bediening/bediening';
import { maakAankomst, neemUitTrein } from '../trein/aankomst';
import { leesDeuren } from '../trein/deuren';
import { isOpen, isVertrokken, rijdMee } from '../trein/meerijden';
import { maakOvergeven } from '../trein/overgeven';
import type { Perrondienst, Perronopzet } from '../trein/perrondienst';
import { maakRustigInstappen } from './instappen';
import { maakUitstappen } from './uitstappen';
import { maakVervagen } from './vervagen';

/** Zoveel tijd zit er tussen twee mensen bij dezelfde trein. */
const BEURT_SEC = 1.5;

/** In- en uitstappen voor wie weinig beweging wil: niemand loopt, mensen vervagen op het perron en verschijnen in de trein. */
export function maakRustigPerron(opzet: Perronopzet): Perrondienst {
  const { treinen, mensen, zicht, bijWeg, bestemmingen, komtZo } = opzet;
  const vervagen = maakVervagen();
  const komAan = maakAankomst(opzet);
  const { stapUit, ruimOp } = maakUitstappen(opzet, vervagen);
  const stapIn = maakRustigInstappen(opzet, vervagen);
  const gevuld = new WeakSet<Haltetrein>();
  const beurt = new WeakMap<Haltetrein, number>();
  const ritten = () => mensen().filter(({ rit }) => rit);
  const overgeven = maakOvergeven({ ...opzet.overgave, ritten, ik: opzet.ik });

  function regelTrein(halte: Haltetrein, sec: number) {
    if (halte.fase === 'komt' && !gevuld.has(halte) && halte.langs !== 0 && komAan(halte)) gevuld.add(halte);
    if (isOpen(halte)) neemUitTrein(halte, leesDeuren(halte), opzet);
    const nog = (beurt.get(halte) ?? 0) - sec;
    beurt.set(halte, nog);
    if (isOpen(halte) && nog <= 0 && (stapUit(halte) || stapIn(halte))) beurt.set(halte, BEURT_SEC);
  }

  return {
    ververs(sec: number) {
      const er = treinen();
      for (const halte of er) regelTrein(halte, sec);
      overgeven.ververs();
      for (const r of ritten()) {
        rijdMee(r, r.rit!);
        if (!er.includes(r.rit!.halte) || isVertrokken(r, r.rit!, zicht)) bijWeg(r);
      }
      ruimOp(sec);
      vervagen.ververs(sec);
    },
    vertrek: overgeven.laatsten,
    verder: () => false,
    wachtOpTrein: (r) => komtZo(bestemmingen.treinenVan(r)),
    bijTreinen: (): Aanwezige[] => ritten().map(({ wie, loper: { plek } }) => ({ wie: `reiziger-${wie}`, ...plek })),
  };
}
