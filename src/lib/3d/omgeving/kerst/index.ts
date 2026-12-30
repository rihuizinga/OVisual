import * as THREE from 'three';
import { seizoen } from '@/lib/tijd/seizoen';
import { maakProjectie } from '../../spoor/wereld';
import { maakNagebouwd } from '../bijzonder/nagebouwd';
import { maakLichtpunten, type Lichtplek } from './lichtpunten';
import { ORNAMENT_M, ornamentlampjes } from './ornament';
import kaart from './plekken.json';

const MIDDEN = { lat: 52.0117, lng: 4.3594 };
/** Hoog genoeg voor een bestelbus, en onder de dakgoten. */
const HANGT_M = 6.6;
/** Aan elke kant blijft dit vrij tot de gevel. */
const VRIJ_M = 1.2;
const [KABEL_M, STANG_M] = [0.025, 0.05];

/** `half` is van het midden tot de gevel, aan allebei de kanten even ver. */
export interface Hangplek extends Lichtplek {
  half: number;
}

/** De kabel loopt van gevel naar gevel; het ornament krimpt mee in een smalle straat. */
export function hangplekken(): Hangplek[] {
  const naar = maakProjectie(MIDDEN);
  return kaart.plekken.map(([lat, lng, graden, half]) => {
    const [x, z] = naar([lat!, lng!]);
    return {
      x, z, y: HANGT_M, half: half!, maat: Math.min(1, (2 * (half! - VRIJ_M)) / ORNAMENT_M),
      // Van noord met de klok mee naar draaien om de hoogteas, waarbij het ornament langs x ligt.
      draai: Math.PI / 2 - (graden! * Math.PI) / 180,
    };
  });
}

/** Per plek de kabel, en boven elke vleugel een stang. */
function maakKabels(plekken: readonly Hangplek[]) {
  const stof = new THREE.MeshStandardMaterial({ color: '#4a4e55', roughness: 0.7, metalness: 0.3 });
  const kabels = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stof, plekken.length * 3);
  const [stand, plaats] = [new THREE.Object3D(), new THREE.Object3D()];
  plaats.add(stand);
  let nr = 0;
  for (const { x, y, z, draai, maat, half } of plekken) {
    plaats.position.set(x, y, z);
    plaats.rotation.y = draai;
    const stang = (kant: number) => [kant * 3 * maat, 4.4 * maat, STANG_M] as const;
    for (const [midden, lang, dik] of [[0, half * 2, KABEL_M] as const, stang(-1), stang(1)]) {
      stand.position.set(midden, 0, 0);
      stand.scale.set(lang, dik, dik);
      plaats.updateMatrixWorld(true);
      kabels.setMatrixAt(nr++, stand.matrixWorld);
    }
  }
  return { kabels, stof };
}

/** Kerstverlichting boven de grachten en winkelstraten van Delft, van 1 december tot en met 6 januari. */
export function maakKerstverlichting({ lampen }: { lampen: { value: number } }, moment = new Date()) {
  const gebouw = maakNagebouwd(MIDDEN, () => {
    const plekken = hangplekken();
    const licht = maakLichtpunten(ornamentlampjes(), plekken, lampen);
    const { kabels, stof } = maakKabels(plekken);
    return {
      vorm: new THREE.Group().add(licht.beeld, kabels),
      opruimen() {
        licht.opruimen();
        stof.dispose();
      },
    };
  });
  return { ...gebouw, verplaats: (midden: typeof MIDDEN) => (seizoen(moment).kerst ? gebouw.verplaats(midden) : null) };
}
