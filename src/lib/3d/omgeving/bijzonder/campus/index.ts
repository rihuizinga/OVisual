import * as THREE from 'three';
import type { Gevelstand } from '../../pand/materiaal';
import { wijzerstand } from '../markt/materiaal';
import { maakNagebouwd } from '../nagebouwd';
import { bouwBieb } from './bieb';
import { bouwEwi } from './ewi';
import { maakLogo } from './logo';
import { Maaksel } from './maaksel';
import { HOEK } from './maten';
import { maakCampusmateriaal } from './materiaal';
import { bouwSw2 } from './sw2';
import { bouwVeldspullen, bouwVloeren } from './velden';

/** Zo vaak kijkt de klok op EWI hoe laat het is. */
const KLOK_MS = 5000;

/** De campus van de TU Delft: EWI, de bibliotheek, SW2 en de sportvelden bij X. Losse vormen, zodat wat achter je ligt wegvalt. */
export const maakCampus = (stand: Gevelstand) => maakNagebouwd(HOEK, () => {
  const klok = { value: new THREE.Vector2() };
  const [materiaal, opGrond] = [maakCampusmateriaal(stand, klok), maakCampusmateriaal(stand, klok, true)];
  const logo = maakLogo(stand);
  const maakDeel = (bouw: (maak: Maaksel) => void, stof = materiaal) => {
    const maak = new Maaksel();
    bouw(maak);
    const deel = new THREE.Mesh(maak.bouw(), stof);
    deel.receiveShadow = true;
    deel.castShadow = stof === materiaal;
    return deel;
  };
  const ewi = maakDeel(bouwEwi);
  let gezet = -Infinity;
  ewi.onBeforeRender = () => {
    const nu = Date.now();
    if (nu - gezet < KLOK_MS) return;
    gezet = nu;
    klok.value.set(...wijzerstand(nu));
  };
  return {
    vorm: new THREE.Group().add(
      ewi, logo.letters, maakDeel(bouwBieb), maakDeel(bouwSw2), maakDeel(bouwVloeren, opGrond), maakDeel(bouwVeldspullen),
    ),
    opruimen() {
      logo.opruimen();
      materiaal.dispose();
      opGrond.dispose();
    },
  };
});
