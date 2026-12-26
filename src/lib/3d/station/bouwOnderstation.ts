import * as THREE from 'three';
import type { Plattegrond } from '@/services/ov/types';
import type { Materialen } from '../spoor/materialen';
import type { Punt } from '../spoor/spoorpad';
import { ligtIn, type Projectie } from '../spoor/wereld';
import { bouwPalen } from './bouwKappen';
import { bouwStation, type Stationsdelen } from './bouwStation';
import { onderlaag } from './lagen';
import { lengteas } from './vorm';

const PLAFOND_Y = 8;
const MARGE_M = 3;
const TUSSEN_LICHTLIJNEN_M = 7;

/** Rechthoek om alle perrons en de sporen ernaast, gedraaid met de perrons mee. */
function omhulling(perrons: Punt[][], sporen: Punt[][]) {
  const { midden, richting: [rx, rz], half } = lengteas(perrons.flat());
  const naarAs = ([x, z]: Punt): Punt => [(x - midden[0]) * rx + (z - midden[1]) * rz, (z - midden[1]) * rx - (x - midden[0]) * rz];
  const opzij = [...perrons.flat(), ...sporen.flat()].map(naarAs).filter(([langs]) => Math.abs(langs) < half).map(([, dwars]) => dwars);
  const [van, tot] = [Math.min(...opzij) - MARGE_M, Math.max(...opzij) + MARGE_M];
  const dwars = (van + tot) / 2;
  return { x: midden[0] - rz * dwars, z: midden[1] + rx * dwars, hoek: Math.atan2(-rz, rx), lengte: half * 2, breedte: tot - van };
}

/** Wanden, vloer en plafond met lichtlijnen. De vorm volgt de perrons; de afwerking is een benadering. */
function bouwHal(perrons: Punt[][], sporen: Punt[][], { hal, lamp }: Materialen): THREE.Group {
  const { x, z, hoek, lengte, breedte } = omhulling(perrons, sporen);
  const kanten = [hal.opening, hal.opening, hal.plafond, hal.vloer, hal.wand, hal.wand];
  const doos = new THREE.Mesh(new THREE.BoxGeometry(lengte, PLAFOND_Y, breedte), kanten);
  doos.position.y = PLAFOND_Y / 2 - 0.02;
  const groep = new THREE.Group().add(doos);
  const aantal = Math.max(2, Math.floor(breedte / TUSSEN_LICHTLIJNEN_M));
  for (let i = 0; i < aantal; i++) {
    const lijn = new THREE.Mesh(new THREE.BoxGeometry(lengte, 0.06, 0.18), lamp);
    lijn.position.set(0, PLAFOND_Y - 0.08, ((i + 0.5) / aantal - 0.5) * breedte);
    groep.add(lijn);
  }
  groep.position.set(x, 0, z);
  groep.rotation.y = hoek;
  return groep;
}

export function bouwOnderstation(plattegrond: Plattegrond, naar: Projectie, eigen: string[], materialen: Materialen): Stationsdelen {
  const station = bouwStation(onderlaag(plattegrond), naar, eigen, materialen);
  const vrij = ({ x, z }: { x: number; z: number }) => !station.gaten.some((gat) => ligtIn([x, z], gat));
  station.groep.add(bouwHal(station.perrons, station.treinsporen, materialen), ...bouwPalen(station.perrons, materialen, PLAFOND_Y, vrij));
  return station;
}
