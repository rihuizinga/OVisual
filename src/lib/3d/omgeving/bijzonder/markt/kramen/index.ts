import * as THREE from 'three';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { NOORDKANT } from '../terras/maten';
import { maakOvergang, tekenAlleenInBeeld, type Vloeistof } from '../vorm/lagen';
import { maakMetselaar } from '../vorm/metselaar';
import { opPlek } from '../vorm/vormen';
import { bouwKraam } from './kraam';
import { isMarkt, KRAMEN } from './maten';

const DICHTBIJ_M = 130;
const WEG_M = 170;
/** Zo vaak kijken we op de klok. */
const KLOK_MS = 5000;

/**
 * De weekmarkt. Hij bestaat alleen als het marktdag was toen de wereld openging, en als je op of vlak bij de Markt bent.
 * Na sluitingstijd ruimen de kooplui hun waren op. De lege kramen blijven staan, want daar loop je omheen.
 */
export function maakKramen({ materiaal, vloei }: Vloeistof, marktdag: boolean): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(NOORDKANT);
  const wissel = maakOvergang(vloei);
  let stappen: (() => void)[] = [];
  let kramen: THREE.Mesh | null = null;
  let [gekeken, open] = [-Infinity, true];

  function maakStappen(): (() => void)[] {
    const m = maakMetselaar();
    return [
      ...KRAMEN.map(({ x, z, graden, soort }) => () => m.in(opPlek(x, 0, z, graden), () => bouwKraam(m, soort))),
      () => {
        kramen = voegToe(new THREE.Mesh(m.klaar(), materiaal));
        tekenAlleenInBeeld(kramen);
      },
    ];
  }
  function ruimOp() {
    kramen?.removeFromParent();
    kramen?.geometry.dispose();
    kramen = null;
    stappen = [];
  }
  return {
    groep, zet,
    ververs(camera, tot, nu) {
      if (!marktdag) return false;
      if (Math.abs(nu - gekeken) > KLOK_MS) [gekeken, open] = [nu, isMarkt(nu)];
      const afstand = ver(camera);
      if (afstand > WEG_M) ruimOp();
      if (!kramen && !stappen.length && afstand <= DICHTBIJ_M) stappen = maakStappen();
      const bouwt = stappen.length > 0;
      while (stappen.length && performance.now() < tot) stappen.shift()!();
      const wisselt = kramen !== null && wissel(kramen, open ? 'dichtbij' : 'ver');
      return bouwt || wisselt;
    },
    opruimen() {
      ruimOp();
      groep.removeFromParent();
    },
  };
}
