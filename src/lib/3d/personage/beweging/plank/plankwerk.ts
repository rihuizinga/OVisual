import * as THREE from 'three';
import { klem, kortsteDraai } from '../../../../rekenen/getal';
import type { Plaats, Stand } from '../../../wereld/typen';
import type { Personagehouding } from '../hand/drager';
import { HALF_BREED, HALF_LANG, maakPlank, schuinte, stuk } from './plank';

export interface Plankplek {
  /** Midden van de drempel, op de hoogte van het perron, met je gezicht naar de trein. */
  deur: Stand;
  /** Hoeveel hoger de vloer van de trein is, in meters. */
  stijging: number;
}

/** Waar de medewerker mee bezig is. Bij `draagt` loopt die mee met `waar`; het andere gaat vanzelf op de goede plek naast de deur. */
export type Plankstap = 'draagt' | 'legt' | 'wacht' | 'haalt';

export interface Plankbeurt {
  doet: Plankstap;
  /** Alleen bij `draagt`: waar iemand nu loopt en hoe hard. */
  waar?: Stand & { snelheid: number };
  /** Wie de plank gebruikt: die wordt aangekeken, en de plank blijft liggen zolang die erop is. */
  klant?: Plaats | null;
}

const [LOOPT, DRAAIT, TREKT] = [1.25, 3.6, 2.4];
/** Zo lang duurt neerleggen en openklappen; weghalen is dezelfde beweging terug. */
const LEGT_S = 5.2;
/** Naast de plank, gezien vanaf het perron: opzij en van de trein af. */
const [NAAST_M, VAN_TREIN_M] = [HALF_BREED + 0.42, 1.1];
/** Zo hangt de plank aan de hand: opzij, hoog en naar voren vanuit het lijf. */
const HAND = [0.27, 0.79, 0.02] as const;
/** Wanneer wat gebeurt, als deel van `LEGT_S`: neerleggen, in de lengte openklappen, en in de breedte. */
const [NEER, LENGTE, BREEDTE] = [[0, 0.34], [0.42, 0.68], [0.76, 1]] as const;

/** Loopt recht naar een plek, draait en komt rustig tot stilstand. Klaar als die er staat en goed kijkt. */
function loopNaar(h: Personagehouding, doel: Stand, sec: number): boolean {
  const [dx, dz] = [doel.x - h.x, doel.z - h.z];
  const ver = Math.hypot(dx, dz);
  const weg = ver > 0.015;
  const draai = kortsteDraai((weg ? Math.atan2(dx, -dz) : doel.hoek) - h.hoek);
  h.hoek += klem(draai, -DRAAIT * sec, DRAAIT * sec);
  const hard = weg && Math.abs(draai) < 0.5 ? Math.min(LOOPT, ver * 2.2 + 0.12) : 0;
  h.snelheid = weg ? h.snelheid + klem(hard - h.snelheid, -TREKT * 2 * sec, TREKT * sec) : 0;
  const deel = weg ? Math.min(1, (h.snelheid * sec) / ver) : 1;
  h.x += dx * deel;
  h.z += dz * deel;
  h.gebaar = h.snelheid > 0.05 ? 'lopen' : 'staan';
  return !weg && Math.abs(draai) < 0.02;
}

/** De plank in de wereld: aan de hand, op de drempel, of ertussenin. */
function maakLigging({ deur, stijging }: Plankplek) {
  const plank = maakPlank();
  const [aan, op] = [new THREE.Object3D(), new THREE.Object3D()];
  const draai = new THREE.Matrix4();
  const [langs, breed, dik] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  op.rotation.order = 'YXZ';

  /** Dicht, op zijn kant, met het handvat boven. */
  function aanHand({ x, y, z, hoek }: Stand) {
    const [c, s] = [Math.cos(hoek), Math.sin(hoek)];
    langs.set(s, 0, -c);
    breed.set(0, 1, 0);
    dik.crossVectors(langs, breed);
    aan.quaternion.setFromRotationMatrix(draai.makeBasis(breed, dik, langs));
    const [opzij, hoog, voor] = HAND;
    aan.position.set(x + c * opzij + s * voor, y + hoog, z + s * opzij - c * voor);
    aan.position.addScaledVector(breed, -HALF_BREED - 0.045).addScaledVector(langs, -HALF_LANG / 2).addScaledVector(dik, -0.044);
  }

  return {
    plank,
    /** `deel` is hoe ver de plank gelegd is, van 0 (aan de hand) tot 1 (open op de drempel). */
    zet(deel: number, wie: Stand) {
      const neer = stuk(deel, ...NEER);
      const lengte = stuk(deel, ...LENGTE);
      op.position.set(deur.x, deur.y + stijging, deur.z);
      op.rotation.set(schuinte(stijging, lengte), -deur.hoek, 0);
      aanHand(wie);
      plank.groep.position.lerpVectors(aan.position, op.position, neer);
      // Onderweg gaat hij in een boogje, zodat hij niet door de grond of de trein zakt.
      plank.groep.position.y += 0.12 * Math.sin(Math.PI * neer);
      plank.groep.quaternion.slerpQuaternions(aan.quaternion, op.quaternion, neer);
      plank.vouw(lengte, stuk(deel, ...BREEDTE));
      plank.groep.updateMatrixWorld(true);
    },
  };
}

/** Welke greep de hand nu vast heeft; ertussen laat hij los. */
function kiesGreep(deel: number): 'handvat' | 'helft' | 'klep' | null {
  if (deel < NEER[1] + 0.02) return 'handvat';
  if (deel < LENGTE[1] - 0.04) return 'helft';
  // De klep valt het laatste stuk vanzelf open: zo ver hoeft de hand niet mee.
  return deel < (BREEDTE[0] + BREEDTE[1]) / 2 + 0.01 ? 'klep' : null;
}

/**
 * Iemand die een loopplank brengt, neerlegt, wacht tot je erover bent en hem weer oppakt. Alles in de wereld, op tijd per beeld. Laat
 * `draagt` eindigen bij `werkplek`; het laatste stukje loopt de medewerker zelf.
 */
export function maakPlankwerk(plek: Plankplek) {
  const { deur } = plek;
  const ligging = maakLigging(plek);
  const [c, s] = [Math.cos(deur.hoek), Math.sin(deur.hoek)];
  const werkplek: Stand = {
    x: deur.x + c * NAAST_M - s * VAN_TREIN_M, y: deur.y, z: deur.z + s * NAAST_M + c * VAN_TREIN_M, hoek: deur.hoek - Math.PI / 2,
  };
  const houding: Personagehouding = { ...werkplek, snelheid: 0, gebaar: 'staan', blik: 0 };
  const greep = new THREE.Vector3();
  const tilt = { rechts: { x: 0, y: 0, z: 0 } };
  let [deel, klaar] = [0, false];

  /** Staat er iemand op de plank, dan blijft hij liggen. */
  function opPlank(klant: Plaats | null): boolean {
    if (!klant) return false;
    const [dx, dz] = [klant.x - deur.x, klant.z - deur.z];
    const [opzij, af] = [c * dx + s * dz, c * dz - s * dx];
    return Math.abs(opzij) < HALF_BREED + 0.35 && af > -0.6 && af < 2 * HALF_LANG + 0.4;
  }

  function doe(sec: number, { doet, waar, klant = null }: Plankbeurt): boolean {
    if (doet === 'draagt') {
      if (waar) Object.assign(houding, waar);
      houding.gebaar = houding.snelheid > 0.05 ? 'lopen' : 'staan';
      return deel === 0;
    }
    if (doet === 'wacht') return loopNaar(houding, werkplek, sec);
    const doel = doet === 'legt' ? 1 : 0;
    if (deel === doel) return true;
    if (loopNaar(houding, werkplek, sec) && (doet === 'legt' || !opPlank(klant))) {
      deel = klem(deel + (Math.sign(doel - deel) * sec) / LEGT_S, 0, 1);
    }
    return false;
  }

  /** De hand gaat mee met wat er nu van de plank beweegt. */
  function pakVast(doet: Plankstap) {
    const wat = doet === 'wacht' || (doet === 'haalt' && deel === 1) ? null : kiesGreep(deel);
    houding.tilt = wat ? tilt : undefined;
    if (!wat) return;
    ligging.plank.grepen[wat].getWorldPosition(greep);
    Object.assign(tilt.rechts, { x: greep.x, y: greep.y, z: greep.z });
  }

  function kijk(sec: number, naar: Plaats | null) {
    const hoek = naar ? kortsteDraai(Math.atan2(naar.x - houding.x, houding.z - naar.z) - houding.hoek) : 0;
    houding.blik = houding.blik! + (klem(hoek, -1.2, 1.2) - houding.blik!) * (1 - Math.exp(-sec * 5));
    houding.gezicht = naar ? 'blij' : 'neutraal';
  }

  return {
    /** De plank; zet hem in de wereld naast de personages. */
    groep: ligging.plank.groep,
    /** Hierheen loop je met de plank; de medewerker staat er naast de deur, met het gezicht naar de plank. */
    werkplek,
    /** Is de handeling van nu klaar? Bij `draagt` altijd, bij `wacht` als de medewerker klaarstaat. */
    get klaar() { return klaar; },
    /** Ligt de plank vast en mag je erover? */
    get ligt() { return deel === 1; },
    /** Hoe ver de plank er ligt, van 0 tot 1. Boven 0 mag de deur niet dicht en de trein niet weg. */
    get deel() { return deel; },
    /** Roep dit elk beeld aan en geef wat eruit komt aan `zet`. */
    volg(sec: number, beurt: Plankbeurt): Personagehouding {
      klaar = doe(sec, beurt);
      ligging.zet(deel, houding);
      pakVast(beurt.doet);
      kijk(sec, beurt.doet === 'wacht' ? (beurt.klant ?? null) : null);
      return houding;
    },
    opruimen: ligging.plank.opruimen,
  };
}
export type Plankwerk = ReturnType<typeof maakPlankwerk>;
