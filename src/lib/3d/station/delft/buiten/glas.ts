import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import { plaat } from '../../../spoor/vlakken';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { Oppervlak } from '../../basis/oppervlak';
import { GEVEL_Y } from '../plan';
import { cirkel, DAKRAAM } from '../plafond/vorm';
import { DAK, DAKGAT, dakhoogte, DAKRAND, PATIO_Y, verdeelRand } from './dakplan';
import { maakGevelstof, maakOnderkant } from './gevelstof';

/** Een strook glas is zo breed; om en om staan ze iets naar voren. */
const STROOK_M = 1.2;
const VOUW_M = 0.16;

/** Licht gevouwen glas van `onder` tot aan het dak. */
function gevouwen(glas: Oppervlak, rond: readonly Punt[], onder: number) {
  let weg = 0;
  rond.forEach((a, i) => {
    const b = rond[(i + 1) % rond.length]!;
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const punten = verdeelRand(a, b, STROOK_M);
    const uit = (punt: Punt, k: number): Punt => {
      const ver = k % 2 === 1 && k < punten.length - 1 ? VOUW_M : 0;
      return [punt[0] - ((b[1] - a[1]) / lengte) * ver, punt[1] + ((b[0] - a[0]) / lengte) * ver];
    };
    for (let k = 1; k < punten.length; k++) {
      const [p, q] = [punten[k - 1]!, punten[k]!];
      const [[pv, pu], [qv, qu]] = [uit(p, k - 1), uit(q, k)];
      const [hp, hq, verder] = [dakhoogte(p), dakhoogte(q), weg + Math.hypot(q[0] - p[0], q[1] - p[1])];
      glas.vierhoek(
        [[pv, onder, pu], [qv, onder, qu], [qv, hq, qu], [pv, hp, pu]],
        [[weg, onder], [verder, onder], [verder, hq], [weg, hp]],
        [0.85, 0.85, 1, 1],
      );
      weg = verder;
    }
  });
}

/** Het kantoor boven de hal: glas rondom en in de uitsparingen, op een plaat die over de hal steekt. */
export function bouwKantoorglas(plaats: Bouwplaats) {
  const glas = new Oppervlak();
  gevouwen(glas, DAK, PATIO_Y);
  gevouwen(glas, DAKGAT, PATIO_Y);
  const muur = new THREE.Mesh(glas.bouw(), maakGevelstof());
  muur.castShadow = muur.receiveShadow = true;
  plaats.los(muur);
  const gaten = [cirkel(DAKRAAM.v, DAKRAAM.u, DAKRAAM.r + 0.2)];
  const vloer = plaat(DAKRAND, { onder: GEVEL_Y, dikte: PATIO_Y - GEVEL_Y, materiaal: maakOnderkant(), gaten });
  vloer.castShadow = vloer.receiveShadow = true;
  plaats.los(vloer);
}
