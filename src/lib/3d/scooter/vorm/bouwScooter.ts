import * as THREE from 'three';
import type { Fietspunt } from '../../fiets/vorm/bouwsel';
import type { Grepen } from '../../fiets/vorm/bouwFiets';
import { maakLichtvlek } from '../../fiets/vorm/lichtvlek';
import { maakFietsmateriaal } from '../../fiets/vorm/materiaal';
import type { Fietsstand } from '../../fiets/typen';
import type { Plaats } from '../../wereld/typen';
import { MERKEN, type Merk } from '../merken';
import { bouwBok, bouwDeksel, bouwHelm, bouwKofferbak, bouwRomp, bouwVoorkant, bouwWiel } from './delen';
import { opschriftvorm, vormVan } from './geparkeerd';
import { ACHTERAS, HANDVAT, KOFFER, VOETEN, VOET_GROND, VOORAS, WIEL_M, ZADEL, type Fijnheid } from './maten';
import { maakOpschriftstof } from './opschrift';

/** Het stuur draait om deze schuine as, van het stuur naar het voorwiel. */
const STUURPUNT = new THREE.Vector3(0, 0.98, -0.3);
const STUURAS = STUURPUNT.clone().sub(new THREE.Vector3(0, VOORAS[1], -VOORAS[2] + 0.04)).normalize();
/** Het deksel van de koffer scharniert achteraan en gaat zo ver open. */
const SCHARNIER = new THREE.Vector3(0, KOFFER.naad, -(KOFFER.vooruit - KOFFER.lang));
const OPEN_RAD = 1.35;
const KOFFER_PER_S = 3.2;

const STIL: Fietsstand = { x: 0, y: 0, z: 0, hoek: 0, snelheid: 0, helling: 0, stijging: 0, stuur: 0, trapper: 0, gereden: 0 };

function wereldpunt(deel: THREE.Object3D, [rechts, hoog, vooruit]: Fietspunt): Plaats {
  const { x, y, z } = deel.localToWorld(new THREE.Vector3(rechts, hoog, -vooruit));
  return { x, y, z };
}

/** Zet delen om een draaipunt, zodat de groep daar omheen draait. */
function omPunt(punt: THREE.Vector3, ...delen: THREE.Object3D[]): THREE.Group {
  const groep = new THREE.Group();
  groep.position.copy(punt);
  for (const deel of delen) {
    deel.position.sub(punt);
    groep.add(deel);
  }
  return groep;
}

function bouwDelen(merk: Merk, stof: THREE.Material, fijn: Fijnheid) {
  const { lak, koffer, helm } = MERKEN[merk];
  const mesh = (vorm: THREE.BufferGeometry) => Object.assign(new THREE.Mesh(vorm, stof), { castShadow: true, receiveShadow: true });
  const wiel = ([rechts, hoog, vooruit]: Fietspunt) => {
    const deel = mesh(vormVan(lak, (b) => bouwWiel(b, [0, 0, 0], fijn)));
    deel.position.set(rechts, hoog, -vooruit);
    return deel;
  };
  const deksel = mesh(vormVan(koffer, (b) => bouwDeksel(b, fijn)));
  const hoofddeksel = mesh(vormVan(helm, (b) => bouwHelm(b, fijn)));
  hoofddeksel.position.set(0, KOFFER.naad - 0.03, -KOFFER.vooruit);
  return {
    romp: mesh(vormVan(lak, (b) => bouwRomp(b, fijn))),
    bak: mesh(vormVan(koffer, (b) => bouwKofferbak(b, fijn))),
    voorkant: mesh(vormVan(lak, (b) => bouwVoorkant(b, fijn))),
    voorwiel: wiel(VOORAS), achterwiel: wiel(ACHTERAS),
    bok: mesh(vormVan(lak, bouwBok)),
    deksel, helm: hoofddeksel,
    opschrift: new THREE.Mesh(opschriftvorm(), maakOpschriftstof(merk)),
  };
}

/** De koffer gaat rustig open en dicht; de helm zie je alleen als hij erin ligt. */
function maakKoffer({ deksel, helm }: Pick<ReturnType<typeof bouwDelen>, 'deksel' | 'helm'>, scharnier: THREE.Object3D) {
  let [doel, nu, erin] = [0, 0, true];
  const toon = () => {
    scharnier.rotation.x = nu * OPEN_RAD;
    helm.visible = erin && nu > 0.02;
    deksel.visible = true;
  };
  toon();
  return {
    zet: (open: boolean, helmErin: boolean) => void ([doel, erin] = [Number(open), helmErin]),
    ververs(sec: number) {
      nu += Math.max(-sec * KOFFER_PER_S, Math.min(sec * KOFFER_PER_S, doel - nu));
      toon();
    },
  };
}

/** Een elektrische huurscooter met alles wat beweegt: wielen, stuur, bok, koffer en licht. Zelfde handvatten als `bouwFiets`. */
export function bouwScooter(merk: Merk, fijn: Fijnheid = 2) {
  const materiaal = maakFietsmateriaal();
  const delen = bouwDelen(merk, materiaal.materiaal, fijn);
  const stuur = omPunt(STUURPUNT, delen.voorkant, delen.voorwiel);
  const scharnier = omPunt(SCHARNIER, delen.deksel);
  const koffer = maakKoffer(delen, scharnier);
  const [groep, romp] = [new THREE.Group(), new THREE.Group()];
  romp.add(delen.romp, delen.bak, delen.achterwiel, delen.bok, delen.helm, delen.opschrift, stuur, scharnier);
  const lichtvlek = maakLichtvlek(materiaal.lampen);
  groep.add(romp, lichtvlek);
  groep.name = `scooter ${merk}`;
  let nu = STIL;
  const { opzij, hoog, vooruit } = HANDVAT;
  const inStuur = (kant: -1 | 1): Fietspunt => [kant * opzij - STUURPUNT.x, hoog - STUURPUNT.y, vooruit + STUURPUNT.z];
  const voet = (kant: -1 | 1): Fietspunt => [kant * VOETEN.opzij, VOETEN.hoog, VOETEN.vooruit];

  return {
    groep, merk, koffer,
    zetStand(stand: Fietsstand) {
      nu = stand;
      groep.position.set(stand.x, stand.y, stand.z);
      groep.rotation.y = -stand.hoek;
      romp.rotation.set(stand.stijging, 0, -stand.helling);
      stuur.quaternion.setFromAxisAngle(STUURAS, -stand.stuur);
      delen.voorwiel.rotation.x = delen.achterwiel.rotation.x = -stand.gereden / WIEL_M;
    },
    /** Op zijn bok, of klaar om te rijden. */
    parkeer: (aan: boolean) => void (delen.bok.visible = aan),
    /** 0 is uit, 1 is helemaal donker buiten. */
    zetLicht(sterkte: number) {
      materiaal.zetLicht(sterkte);
      lichtvlek.visible = sterkte > 0;
    },
    /** Waar je de scooter aanraakt. */
    punten() {
      groep.updateWorldMatrix(true, true);
      return {
        stuur: wereldpunt(romp, [0, hoog + 0.03, vooruit]),
        koffer: wereldpunt(romp, [0, KOFFER.hoog + KOFFER.dik, KOFFER.vooruit]),
      };
    },
    grepen(): Grepen {
      groep.updateWorldMatrix(true, true);
      const stil = Math.abs(nu.snelheid) < 0.15;
      return {
        handen: [wereldpunt(stuur, inStuur(-1)), wereldpunt(stuur, inStuur(1))],
        voeten: [stil ? wereldpunt(groep, VOET_GROND) : wereldpunt(romp, voet(-1)), wereldpunt(romp, voet(1))],
        zadel: wereldpunt(romp, ZADEL), hoek: nu.hoek, helling: nu.helling, stijging: nu.stijging,
      };
    },
    opruimen() {
      groep.removeFromParent();
      groep.traverse((deel) => deel instanceof THREE.Mesh && deel.geometry.dispose());
      delen.opschrift.material.map?.dispose();
      delen.opschrift.material.dispose();
      materiaal.materiaal.dispose();
      lichtvlek.material.dispose();
    },
  };
}

export type Scooter = ReturnType<typeof bouwScooter>;
