import * as THREE from 'three';
import type { Werk } from '../../../navigatie/werk';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { Oppervlak } from '../../basis/oppervlak';
import { reeks } from '../../basis/stelsel';
import { maakDakstof } from './dakstof';
import { breedteBij, NAAD, NOORD, openPlafond, plafondhoogte, ZUID } from './plan';

const VAK_M = 0.75;

/** Het golvende plafond. Het materiaal kiest per beeldpunt tussen glad en latten. */
function* gladvorm(): Werk<THREE.BufferGeometry> {
  const vlak = new Oppervlak();
  // Bij de trap wordt de hal ineens breder; daar begint een nieuw stuk.
  for (const [van, tot] of [[NOORD - 0.2, NAAD.noord], [NAAD.noord, NAAD.zuid], [NAAD.zuid, ZUID]] as const) {
    const us = reeks(van, tot, VAK_M);
    const vakken = van === NAAD.noord ? 38 : 24;
    const rij = (u: number) => {
      const [links, rechts] = breedteBij(Math.min(tot - 0.02, Math.max(van + 0.02, NOORD + 0.02, u))) ?? [0, 0];
      return Array.from({ length: vakken + 1 }, (_, i): Punt => [links + ((rechts - links) * i) / vakken, u]);
    };
    for (let j = 1; j < us.length; j++) {
      const [a, b] = [rij(us[j - 1]!), rij(us[j]!)];
      for (let i = 1; i <= vakken; i++) {
        const hoeken = [a[i - 1]!, a[i]!, b[i]!, b[i - 1]!] as const;
        const punt = ([v, u]: Punt) => [v, plafondhoogte(v, u), u] as const;
        const rand = ([v, u]: Punt): Punt => [openPlafond(v, u), 0];
        const [p, q, r, s] = hoeken;
        vlak.vierhoek([punt(p), punt(q), punt(r), punt(s)], [rand(p), rand(q), rand(r), rand(s)]);
      }
    }
    yield;
  }
  return vlak.bouw();
}

export function* bouwPlafond(plaats: Bouwplaats, kaart: THREE.Texture | undefined): Werk<void> {
  plaats.los(new THREE.Mesh(yield* gladvorm(), maakDakstof(plaats.materialen.licht, kaart)));
}
