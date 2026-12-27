import * as THREE from 'three';
import { hindernisVan, parkeerplekken, scootersVan } from '../../scooter/plek/plekken';
import { maakScooterrij } from '../../scooter/plek/rij';
import type { Meefietsen } from '../fiets/meefietsen';
import type { Stationsplaats } from '../plaats/stationsplaats';
import type { Speler } from '../speler';

interface Opzet {
  code: string;
  station: Pick<Stationsplaats, 'navigatie' | 'grond'>;
  speler: Pick<Speler, 'stand'>;
}

/** Zet de huurscooters erbij op stations waar ze zijn. Voor de rest van de wereld blijft het één ding: waar je op rijdt. */
export function metScooter(fiets: Meefietsen, { code, station: { navigatie, grond }, speler }: Opzet): Meefietsen {
  const scooters = scootersVan(parkeerplekken(code), grond);
  if (scooters.length === 0) return fiets;
  const rij = maakScooterrij(scooters);
  const haalWeg = navigatie.voegToe({ vloeren: [], hindernissen: scooters.map(hindernisVan) });
  return {
    ...fiets,
    groep: new THREE.Group().add(fiets.groep, rij.groep),
    ververs(...beeld) {
      rij.ververs(speler.stand());
      return fiets.ververs(...beeld);
    },
    opruimen() {
      haalWeg();
      rij.opruimen();
      fiets.opruimen();
    },
  };
}
