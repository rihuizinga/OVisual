import type * as THREE from 'three';
import type { Opeten } from '@/lib/winkel/opeten';
import type { Handproducten } from '../product/inHand';

/** Zo lang na het begin van het gebaar pak je iets vast of laat je het los. */
const NA_SEC = 0.5;

/** Wat de speler in de hand heeft: wat je opeet of weg moet gooien, en anders wat je net van het schap hebt gepakt. */
export function maakHand(opeten: Opeten, los: Handproducten, onbetaald: () => string | null) {
  let [ding, sleutel, nieuw, nog]: [THREE.Mesh | null, string, string, number] = [null, '', '', 0];

  function kies(): [string, () => THREE.Mesh] | null {
    const mijn = opeten.vast();
    if (mijn && 'afval' in mijn) return [mijn.afval, () => los.maakAfval(mijn.afval)];
    if (mijn) return [`${mijn.product} ${mijn.deel}`, () => los.maak(mijn.product, mijn.deel)];
    const product = onbetaald();
    return product === null ? null : [product, () => los.maak(product)];
  }

  function wissel(maak: (() => THREE.Mesh) | undefined, naar: string) {
    ding?.removeFromParent();
    ding?.geometry.dispose();
    [ding, sleutel] = [maak?.() ?? null, naar];
  }

  return {
    ding: (): THREE.Object3D | null => ding,
    ververs(sec: number) {
      const [naar, maak] = kies() ?? ['', undefined];
      if (naar === sleutel) return void (nieuw = naar);
      if (naar !== nieuw) [nieuw, nog] = [naar, NA_SEC];
      nog -= sec;
      if (nog <= 0) wissel(maak, naar);
    },
    opruimen() {
      wissel(undefined, '');
      los.opruimen();
    },
  };
}

export type Hand = ReturnType<typeof maakHand>;
