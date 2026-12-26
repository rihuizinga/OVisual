import type * as THREE from 'three';

/** Zo lang na het begin van het gebaar pak je iets vast of laat je het los. */
const NA_SEC = 0.5;

/** Wat er in de hand hoort: een naam die verandert als het iets anders wordt, en hoe je het maakt. */
export type Handkeuze = readonly [naam: string, maak: () => THREE.Mesh] | null;

/** Houdt bij wat iemand vasthoudt, en wisselt dat halverwege het gebaar. */
export function maakHand(kies: () => Handkeuze) {
  let [ding, sleutel, nieuw, nog]: [THREE.Mesh | null, string, string, number] = [null, '', '', 0];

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
    opruimen: () => wissel(undefined, ''),
  };
}

export type Hand = ReturnType<typeof maakHand>;
