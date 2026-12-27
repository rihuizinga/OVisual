import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';
import type { Fietsstand, Fietstype } from '../typen';
import { maakBouwsel, type Bouwsel, type Fietspunt } from './bouwsel';
import { achteras, bouwFrame, vooras } from './frame';
import { bouwLading } from './lading';
import { maakLichtvlek } from './lichtvlek';
import { maakFietsmateriaal, type Fietsmateriaal } from './materiaal';
import { FIETSSOORTEN, type Fietssoort } from './soorten';
import { bouwVoorkant, handvat, stuuras } from './stuur';
import { bouwCranks, bouwPedaal, PEDAAL_OPZIJ_M } from './trappers';
import { bouwAchterop, bouwKettingslot, bouwStandaard, bouwVoorop } from './uitrusting';
import { losWiel, type Fijnheid } from './wielen';

/** Zo schuin staat een fiets op zijn standaard. */
export const LEUNT = -0.11;
const VOET_OPZIJ_M = 0.3;

/** Precieze plekken in de wereld om een personage op of naast de fiets te zetten. Links eerst, dan rechts. */
export interface Grepen {
  handen: readonly [Plaats, Plaats];
  /** Onder de bal van de voet: op het pedaal, of op de grond als je stilstaat. */
  voeten: readonly [Plaats, Plaats];
  /** Midden bovenop het zadel. */
  zadel: Plaats;
  /** Houding van de fiets, om het lijf mee te laten hellen. */
  hoek: number;
  helling: number;
  stijging: number;
}

interface Opties {
  kleur?: string;
  /** Deel het materiaal tussen fietsen; zonder maakt de fiets er zelf een. */
  materiaal?: Fietsmateriaal;
  /** Hoe fijn hij gemaakt is; 2 is voor je eigen fiets, vlak voor je neus. */
  fijn?: Fijnheid;
  /** Een kind in het zitje en boodschappen in de bak, voor wie onderweg is. */
  geladen?: boolean;
}

function mesh(materiaal: THREE.Material, bouw: (b: Bouwsel) => void, kleur?: string): THREE.Mesh {
  const bouwsel = maakBouwsel(kleur);
  bouw(bouwsel);
  const deel = new THREE.Mesh(bouwsel.klaar(), materiaal);
  deel.castShadow = deel.receiveShadow = true;
  return deel;
}

const op = (deel: THREE.Object3D, [rechts, hoog, vooruit]: Fietspunt) => {
  deel.position.set(rechts, hoog, -vooruit);
  return deel;
};

function bouwDelen(soort: Fietssoort, kleur: string, materiaal: THREE.Material, { fijn, geladen }: { fijn: Fijnheid; geladen: boolean }) {
  const frame = mesh(materiaal, (b) => {
    bouwFrame(b, soort, fijn);
    bouwAchterop(b, soort, fijn);
    if (geladen) bouwLading(b, soort);
  }, kleur);
  const voorkant = mesh(materiaal, (b) => {
    bouwVoorkant(b, soort, fijn);
    bouwVoorop(b, soort, fijn);
  }, kleur);
  const wiel = (straal: number) => {
    const deel = new THREE.Mesh(losWiel(straal, soort.band, fijn), materiaal);
    deel.castShadow = true;
    return deel;
  };
  const [voorwiel, achterwiel] = [op(wiel(soort.voorwiel), vooras(soort)), op(wiel(soort.wiel), achteras(soort))];
  const cranks = op(mesh(materiaal, (b) => bouwCranks(b, soort, fijn)), soort.trapas);
  const pedalen = ([-1, 1] as const).map((kant) => {
    const pedaal = mesh(materiaal, (b) => bouwPedaal(b, kant, fijn));
    pedaal.position.y = kant * soort.crank;
    cranks.add(pedaal);
    return pedaal;
  });
  const standaard = mesh(materiaal, (b) => bouwStandaard(b, soort, fijn));
  const slot = mesh(materiaal, (b) => bouwKettingslot(b, soort));
  return { frame, voorkant, voorwiel, achterwiel, cranks, pedalen, standaard, slot };
}

/** Een groep die om de schuine as van het balhoofd draait. */
function maakDraaipunt(soort: Fietssoort, ...delen: THREE.Object3D[]) {
  const { punt, as } = stuuras(soort);
  const draai = new THREE.Group();
  draai.position.copy(punt);
  for (const deel of delen) {
    deel.position.sub(punt);
    draai.add(deel);
  }
  return { draai, zet: (hoek: number) => void draai.quaternion.setFromAxisAngle(as, -hoek) };
}

function wereldpunt(deel: THREE.Object3D, [rechts, hoog, vooruit]: Fietspunt): Plaats {
  const { x, y, z } = deel.localToWorld(new THREE.Vector3(rechts, hoog, -vooruit));
  return { x, y, z };
}

/** Waar je de fiets kunt aanraken. */
function maakPunten(soort: Fietssoort, groep: THREE.Object3D, romp: THREE.Object3D, stuur: THREE.Object3D) {
  const { punt } = stuuras(soort);
  const hand = (kant: -1 | 1): Plaats => {
    const [r, h, v] = handvat(soort, kant);
    return wereldpunt(stuur, [r - punt.x, h - punt.y, v + punt.z]);
  };
  const [, ashoogte, as] = achteras(soort);
  return {
    hand,
    /** Het midden van het stuur, en het ringslot om het achterwiel. */
    punten() {
      groep.updateWorldMatrix(true, true);
      const [links, rechts] = [hand(-1), hand(1)];
      const midden = { x: (links.x + rechts.x) / 2, y: (links.y + rechts.y) / 2, z: (links.z + rechts.z) / 2 };
      return { stuur: midden, slot: wereldpunt(romp, [0, ashoogte + soort.wiel * 0.86, as + soort.wiel * 0.62]) };
    },
  };
}

/** De lampen en hun schijnsel op de weg gaan samen aan. */
function maakLicht(materiaal: Fietsmateriaal) {
  const lichtvlek = maakLichtvlek(materiaal.lampen);
  return {
    lichtvlek,
    zetLicht(sterkte: number) {
      materiaal.zetLicht(sterkte);
      lichtvlek.visible = sterkte > 0;
    },
  };
}

/** Nederlandse fiets met alles wat hoort te bewegen: wielen, stuur, trappers, standaard en licht. */
export function bouwFiets(type: Fietstype, { kleur, materiaal = maakFietsmateriaal(), fijn = 2, geladen = false }: Opties = {}) {
  const soort = FIETSSOORTEN[type];
  const delen = bouwDelen(soort, kleur ?? soort.kleuren[0]!, materiaal.materiaal, { fijn, geladen });
  const stuur = maakDraaipunt(soort, delen.voorkant, delen.voorwiel);
  const [groep, romp] = [new THREE.Group(), new THREE.Group()];
  romp.add(delen.frame, stuur.draai, delen.achterwiel, delen.cranks, delen.standaard, delen.slot);
  const licht = maakLicht(materiaal);
  groep.add(romp, licht.lichtvlek);
  groep.name = type;
  delen.standaard.visible = delen.slot.visible = false;
  let nu: Fietsstand = { x: 0, y: 0, z: 0, hoek: 0, snelheid: 0, helling: 0, stijging: 0, stuur: 0, trapper: 0, gereden: 0 };
  let geparkeerd = false;

  const { hand, punten } = maakPunten(soort, groep, romp, stuur.draai);

  return {
    groep,
    soort,
    punten,
    zetStand(stand: Fietsstand) {
      nu = stand;
      groep.position.set(stand.x, stand.y, stand.z);
      groep.rotation.y = -stand.hoek;
      romp.rotation.set(stand.stijging, 0, -(geparkeerd && soort.standaard === 'opzij' ? LEUNT : stand.helling));
      stuur.zet(stand.stuur);
      delen.voorwiel.rotation.x = -stand.gereden / soort.voorwiel;
      delen.achterwiel.rotation.x = -stand.gereden / soort.wiel;
      delen.cranks.rotation.x = -stand.trapper;
      for (const pedaal of delen.pedalen) pedaal.rotation.x = stand.trapper;
    },
    /** Neergezet, op slot met een ketting en op de standaard. In een rek is die niet nodig. */
    parkeer(aan: boolean, opSlot = aan, standaard = aan) {
      geparkeerd = delen.standaard.visible = aan && standaard;
      delen.slot.visible = aan && opSlot;
      this.zetStand(aan ? { ...nu, helling: 0, snelheid: 0, stuur: geparkeerd && soort.standaard === 'opzij' ? -0.28 : 0 } : nu);
    },
    /** 0 is uit, 1 is helemaal donker buiten. */
    ...licht,
    grepen(): Grepen {
      groep.updateWorldMatrix(true, true);
      const stil = Math.abs(nu.snelheid) < 0.15;
      const pedaal = (kant: -1 | 1) => wereldpunt(delen.pedalen[kant < 0 ? 0 : 1]!, [kant * PEDAAL_OPZIJ_M, 0.013, 0]);
      const grond = wereldpunt(groep, [-VOET_OPZIJ_M, 0, soort.trapas[2] + 0.05]);
      return {
        handen: [hand(-1), hand(1)], voeten: [stil ? grond : pedaal(-1), pedaal(1)], zadel: wereldpunt(romp, soort.zadel),
        hoek: nu.hoek, helling: nu.helling, stijging: nu.stijging,
      };
    },
    opruimen() {
      groep.removeFromParent();
      groep.traverse((deel) => deel instanceof THREE.Mesh && deel.geometry.dispose());
      materiaal.materiaal.dispose();
      licht.lichtvlek.material.dispose();
    },
  };
}

export type Fiets = ReturnType<typeof bouwFiets>;
