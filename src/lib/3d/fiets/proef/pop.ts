import * as THREE from 'three';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Grepen } from '../vorm/bouwFiets';

/** Eenvoudig oefenpopje voor de proefbank. In de app zet het echte personage zijn handen en voeten op `grepen()`. */
const [BOVENBEEN, ONDERBEEN, BOVENARM, ONDERARM] = [0.45, 0.46, 0.3, 0.29];
const OMHOOG = new THREE.Vector3(0, 1, 0);

const vec = ({ x, y, z }: Plaats) => new THREE.Vector3(x, y, z);

/** Plek van knie of elleboog: twee botten van vaste lengte, gebogen in de richting van `buig`. */
export function gewricht(van: THREE.Vector3, naar: THREE.Vector3, eerste: number, tweede: number, buig: THREE.Vector3): THREE.Vector3 {
  const lijn = naar.clone().sub(van);
  const ver = Math.min(lijn.length(), (eerste + tweede) * 0.999);
  lijn.normalize();
  const langs = (eerste * eerste - tweede * tweede + ver * ver) / (2 * ver);
  const opzij = Math.sqrt(Math.max(0, eerste * eerste - langs * langs));
  const dwars = buig.clone().addScaledVector(lijn, -buig.dot(lijn)).normalize();
  return van.clone().addScaledVector(lijn, langs).addScaledVector(dwars, opzij);
}

const stof = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });

export function maakPop() {
  const groep = new THREE.Group();
  const [broek, jas, huid, haar, schoen] = [stof('#2b3547'), stof('#b0673c'), stof('#c99b7d'), stof('#3a2a20'), stof('#221f1e')];
  const deel = (vorm: THREE.BufferGeometry, materiaal: THREE.Material) => {
    const ding = new THREE.Mesh(vorm, materiaal);
    ding.castShadow = true;
    groep.add(ding);
    return ding;
  };
  const bot = (dik: number, eind: number, materiaal: THREE.Material) => deel(new THREE.CylinderGeometry(eind, dik, 1, 12), materiaal);
  const zet = (ding: THREE.Mesh, van: THREE.Vector3, naar: THREE.Vector3) => {
    const as = naar.clone().sub(van);
    ding.scale.y = as.length();
    ding.quaternion.setFromUnitVectors(OMHOOG, as.normalize());
    ding.position.copy(van).add(naar).multiplyScalar(0.5);
  };
  const benen = [0, 1].map(() => ({
    boven: bot(0.085, 0.062, broek), onder: bot(0.06, 0.042, broek), voet: deel(new THREE.BoxGeometry(0.095, 0.07, 0.26), schoen),
  }));
  const armen = [0, 1].map(() => ({
    boven: bot(0.055, 0.045, jas), onder: bot(0.045, 0.035, jas), hand: deel(new THREE.SphereGeometry(0.042, 12, 8), huid),
  }));
  const romp = deel(new THREE.CapsuleGeometry(0.15, 0.34, 6, 16).scale(1.15, 1, 0.8), jas);
  const hoofd = deel(new THREE.SphereGeometry(0.105, 18, 14).scale(0.9, 1.15, 1), huid);
  const kapsel = deel(new THREE.SphereGeometry(0.115, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.95, 1.15, 1.02), haar);

  return {
    groep,
    ververs({ handen, voeten, zadel, hoek, helling }: Grepen) {
      const vooruit = new THREE.Vector3(Math.sin(hoek), 0, -Math.cos(hoek));
      const rechts = new THREE.Vector3(Math.cos(hoek), 0, Math.sin(hoek));
      const op = OMHOOG.clone().addScaledVector(rechts, Math.tan(helling) * 0.8).normalize();
      const heup = vec(zadel).addScaledVector(op, 0.09).addScaledVector(vooruit, -0.02);
      const nek = heup.clone().addScaledVector(op, 0.5).addScaledVector(vooruit, 0.09);
      romp.position.copy(heup).lerp(nek, 0.48);
      romp.quaternion.setFromUnitVectors(OMHOOG, nek.clone().sub(heup).normalize());
      romp.rotateY(-hoek);
      hoofd.position.copy(nek).addScaledVector(op, 0.2).addScaledVector(vooruit, 0.03);
      kapsel.position.copy(hoofd.position).addScaledVector(op, 0.012).addScaledVector(vooruit, -0.012);
      for (const ding of [hoofd, kapsel]) ding.rotation.y = -hoek;
      [-1, 1].forEach((kant, i) => {
        const been = benen[i]!;
        const enkel = vec(voeten[i]!).addScaledVector(OMHOOG, 0.09).addScaledVector(vooruit, -0.08);
        const lies = heup.clone().addScaledVector(rechts, kant * 0.09);
        const knie = gewricht(lies, enkel, BOVENBEEN, ONDERBEEN, vooruit.clone().addScaledVector(rechts, kant * 0.12));
        zet(been.boven, lies, knie);
        zet(been.onder, knie, enkel);
        been.voet.position.copy(vec(voeten[i]!)).addScaledVector(OMHOOG, 0.04).addScaledVector(vooruit, -0.02);
        been.voet.rotation.y = -hoek;
        const arm = armen[i]!;
        const schouder = nek.clone().addScaledVector(rechts, kant * 0.19).addScaledVector(op, -0.05);
        const hand = vec(handen[i]!).addScaledVector(OMHOOG, 0.02);
        const naarBuiten = rechts.clone().multiplyScalar(kant * 0.6).addScaledVector(OMHOOG, -1);
        const elleboog = gewricht(schouder, hand, BOVENARM, ONDERARM, naarBuiten);
        zet(arm.boven, schouder, elleboog);
        zet(arm.onder, elleboog, hand);
        arm.hand.position.copy(hand);
      });
    },
  };
}

/** Grepen voor wie staat of loopt; met een fiets aan de hand liggen de handen op het stuur. */
export function staandeGrepen({ x, y, z, hoek }: Stand, stuur: readonly [Plaats, Plaats] | null): Grepen {
  const naast = (rechts: number, hoog: number, vooruit: number): Plaats => ({
    x: x + Math.cos(hoek) * rechts + Math.sin(hoek) * vooruit, y: y + hoog, z: z + Math.sin(hoek) * rechts - Math.cos(hoek) * vooruit,
  });
  return {
    handen: stuur ?? [naast(-0.27, 0.82, 0.05), naast(0.27, 0.82, 0.05)], voeten: [naast(-0.1, 0, 0.05), naast(0.1, 0, 0.02)],
    zadel: naast(0, 0.86, 0), hoek, helling: 0, stijging: 0,
  };
}
