import * as THREE from 'three';
import type { Bouwsel, Stof } from '../../fiets/vorm/bouwsel';

/** Doorsnede van een ronde kap: het midden, de halve breedte en de halve dikte. */
export interface Snede {
  hoog: number;
  vooruit: number;
  breed: number;
  dik: number;
}

/** Tussen een ovaal en een blok in: platte zijkanten met ronde hoeken. */
const HOEKIG = 0.62;
const bol = (waarde: number) => Math.sign(waarde) * Math.abs(waarde) ** HOEKIG;

/**
 * Trekt een gladde huid over een rij doorsneden, met beide einden dicht. `lang` zet ze achter elkaar, zoals de kap onder het zadel;
 * `hoog` stapelt ze, zoals het schild voor je benen.
 */
export function huid(b: Bouwsel, richting: 'lang' | 'hoog', sneden: readonly Snede[], stof: Stof, rond = 14) {
  const plekken: number[] = [];
  const index: number[] = [];
  const zet = ({ hoog, vooruit, breed, dik }: Snede, hoek: number) => {
    const [opzij, uit] = [bol(Math.cos(hoek)) * breed, bol(Math.sin(hoek)) * dik];
    plekken.push(opzij, richting === 'lang' ? hoog + uit : hoog, -(richting === 'lang' ? vooruit : vooruit + uit));
  };
  sneden.forEach((snede, i) => {
    for (let j = 0; j < rond; j++) {
      zet(snede, (j / rond) * Math.PI * 2);
      if (i === sneden.length - 1) continue;
      const [a, c] = [i * rond + j, i * rond + ((j + 1) % rond)];
      index.push(a, c, a + rond, c, c + rond, a + rond);
    }
  });
  for (const [begin, om] of [[0, false], [(sneden.length - 1) * rond, true]] as const) {
    for (let j = 1; j < rond - 1; j++) index.push(begin, ...(om ? [begin + j, begin + j + 1] : [begin + j + 1, begin + j]));
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  // Van achter naar voor of van onder naar boven: in één van de twee moet de buitenkant omgedraaid.
  vorm.setIndex(draaiBuiten(plekken, index));
  vorm.computeVertexNormals();
  b.vorm(vorm, stof);
}

/** Zorgt dat alle driehoeken naar buiten kijken, zodat het licht klopt. */
function draaiBuiten(plekken: readonly number[], index: number[]): number[] {
  const punt = (i: number) => new THREE.Vector3(plekken[i * 3], plekken[i * 3 + 1], plekken[i * 3 + 2]);
  let inhoud = 0;
  for (let i = 0; i < index.length; i += 3) inhoud += punt(index[i]!).dot(punt(index[i + 1]!).cross(punt(index[i + 2]!)));
  if (inhoud >= 0) return index;
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2]!, index[i + 1]!];
  return index;
}

/** Een breed spatbord over een deel van het wiel. Hoeken in graden: 0 is bovenop, naar voren is positief. */
export function spatbord(
  b: Bouwsel, { hoog, vooruit, breed, dik: straal }: Snede, [van, tot]: readonly [number, number], stof: Stof, stukken = 10,
) {
  const lengte = ((tot - van) * Math.PI) / 180;
  const boog = new THREE.CylinderGeometry(straal, straal, breed * 2, stukken, 1, true, -(tot * Math.PI) / 180 + Math.PI, lengte);
  // De as van de cilinder komt dwars te liggen; hoek 0 wijst daarna omhoog.
  b.vorm(boog.rotateZ(Math.PI / 2).rotateX(Math.PI / 2).translate(0, hoog, -vooruit), stof);
}
