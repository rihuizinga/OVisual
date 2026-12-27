import type * as THREE from 'three';
import type { Uiterlijk } from '../../../personage/uiterlijk';
import type { Plaats } from '../../../wereld/typen';
import type { Spoorbocht } from '../../vorm/spoorbocht';
import type { Binnenkaart } from '../binnenkaart';
import type { Inzittende } from '../figuren';
import { inTrein } from '../gang';
import type { Controleopzet } from './beurt';
import { maakTreinconducteur, type Treinconducteur } from './conducteur';

interface Opzet {
  bocht: Spoorbocht;
  kaart: () => Binnenkaart;
  /** Wie er vandaag op deze trein werkt. */
  nummer: number;
  uiterlijk: () => Uiterlijk;
  groep: THREE.Group;
}

/** Er is één conducteur per trein: staat de trein, dan is hij op het perron, en onderweg is hij hier. */
export function maakConducteurdienst({ bocht, kaart, nummer, uiterlijk, groep }: Opzet) {
  let binnen: Treinconducteur | null = null;
  const wereld = {
    nummer,
    /** Vanaf nu is hij in de trein; `plaats` is waar hij stond. */
    stapIn(plaats: Plaats) {
      if (binnen) return;
      const { langs, opzij, hoogte } = bocht.naarTrein(plaats);
      const naar = Math.atan2(0, Math.sign(opzij) || 1);
      binnen = maakTreinconducteur({
        bocht, kaart: kaart(), nummer, uiterlijk: uiterlijk(),
        begin: { x: langs, y: hoogte, z: opzij, hoek: naar }, post: { x: langs, y: hoogte, z: 0, hoek: naar },
      });
      groep.add(binnen.lampje.beeld);
    },
    /** De trein staat: hij gaat naar het perron. Geeft waar hij was, of null als hij er niet was. */
    stapUit(): Plaats | null {
      if (!binnen) return null;
      binnen.stop();
      binnen.lampje.beeld.removeFromParent();
      binnen.lampje.opruimen();
      const { x, y, z } = binnen.inzittende.stand();
      binnen = null;
      return bocht.naarWereld({ langs: x, opzij: z, hoogte: y });
    },
    passagier: () => binnen?.inzittende.passagier ?? null,
    /** Begint een ronde langs de kaartjes. */
    begin: (opzet: Controleopzet) => binnen?.begin(opzet),
    stop: () => binnen?.stop(),
    bezig: () => binnen?.bezig() ?? false,
    /** Hoe lang hij loopt naar een plek in de wereld, of naar zijn eigen deur. */
    looptijd: (naar?: Plaats) => binnen?.looptijd(naar && inTrein(bocht.naarTrein(naar))) ?? 0,
    /** Wat de speler doet zolang die zijn pas laat zien. */
    houdingSpeler: () => binnen?.houdingSpeler() ?? null,
  };
  return {
    wereld,
    mensen: (): readonly Inzittende[] => (binnen ? [binnen.inzittende] : []),
    ververs(sec: number, mensen: readonly Inzittende[], ik: Parameters<typeof inTrein>[0], rustig: boolean) {
      binnen?.ververs(sec, mensen, inTrein(ik), rustig);
      // Ook als hij nog te ver weg is om te tekenen: anderen willen weten waar hij is.
      binnen?.inzittende.houd(0);
    },
  };
}

export type Conducteurdienst = ReturnType<typeof maakConducteurdienst>['wereld'];
