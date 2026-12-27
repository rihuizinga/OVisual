import * as THREE from 'three';
import { voltooi, type Werk } from '../../navigatie/werk';
import { maakLichtstand, metBinnenlicht, type Lichtstand } from '../../station/basis/binnenlicht';
import { voegSamen } from '../../station/basis/vormen';
import type { Stand } from '../../wereld/typen';
import { bouwCabine } from './cabine';
import { bouwDeurvormen, maakDeuren } from './deuren';
import { bouwInterieur } from './interieur';
import { bouwLampvormen, GLOED as GLOED_LAMP, maakLampen, type Lampnaam } from './lampen';
import { BINNEN, HOOG, KNIEL_M, LANG } from './maten';
import { bouwRomp } from './romp';
import { bouwRuiten } from './ruiten';
import { BUSSCHERMEN, maakSchermen, type Bustekst } from './schermen';
import { bouwStoelen } from './stoelen';
import { bouwWiel, maakWielen } from './wielen';

/** Verder weg zie je niets van het binnenwerk. */
const BINNEN_ZICHT_M = 45;
const GLOED = 2.2;

type Vormen = ReturnType<typeof werkVormen> extends Generator<unknown, infer T> ? T : never;
export interface Busvormen extends Vormen {
  lak: THREE.MeshStandardMaterial;
  glas: THREE.MeshStandardMaterial;
  licht: Lichtstand;
  opruimen: () => void;
}

/** Het licht binnen reikt iets voorbij de wanden; eindigt het er precies op, dan krijgen ze stippels. */
const RUIM_M = 0.03;

/** De vormen een voor een, zodat het beeld intussen doorloopt. */
function* werkVormen() {
  const romp = bouwRomp();
  yield;
  const delen = bouwInterieur();
  yield;
  delen.push(...bouwStoelen(), ...bouwCabine());
  yield;
  const binnen = voegSamen(delen);
  yield;
  const [ruiten, wiel] = [bouwRuiten(), bouwWiel()];
  yield;
  return { romp, binnen, ruiten, wiel, deuren: bouwDeurvormen(), lampen: bouwLampvormen() };
}

/** Vormen en stoffen die alle bussen delen; die maken we één keer, in kleine hapjes. */
export function* werkBusvormen(): Werk<Busvormen> {
  const licht = maakLichtstand();
  licht.halMin.value.set(-BINNEN - RUIM_M, 0.2, 0.3);
  licht.halMax.value.set(BINNEN + RUIM_M, HOOG.plafond + 0.02, LANG - 0.1);
  const lak = metBinnenlicht(
    new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: GLOED, side: THREE.DoubleSide }),
    licht, { lak: true },
  );
  const glas = new THREE.MeshStandardMaterial({
    color: '#46545a', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32, side: THREE.DoubleSide, forceSinglePass: true,
    depthWrite: false,
  });
  const vormen: Vormen = yield* werkVormen();
  return {
    ...vormen, lak, glas, licht,
    opruimen() {
      const { romp, binnen, ruiten, wiel, deuren, lampen } = vormen;
      const alle = [romp, binnen, ruiten, wiel, deuren.glas, ...Object.values(deuren.lijsten), ...Object.values(lampen)];
      for (const vorm of alle) vorm.dispose();
      lak.dispose();
      glas.dispose();
    },
  };
}

/** Hetzelfde in één keer, voor de proefbank en de tests. */
export const maakBusvormen = (): Busvormen => voltooi(werkBusvormen());

/** Eén bus: wielen op de weg, en daarboven een bak die door de knieën kan. */
export function bouwBus(vormen: Busvormen) {
  const { romp, binnen, ruiten, lak, glas } = vormen;
  const [wielen, deuren, lampen, schermen] = [
    maakWielen(vormen.wiel, lak), maakDeuren(vormen.deuren, lak, glas), maakLampen(vormen.lampen, GLOED_LAMP), maakSchermen([BUSSCHERMEN]),
  ];
  const interieur = new THREE.Mesh(binnen, lak);
  const buiten = new THREE.Mesh(romp, lak);
  buiten.castShadow = true;
  const glaswerk = new THREE.Mesh(ruiten, glas);
  glaswerk.renderOrder = 2;
  const bak = new THREE.Group().add(buiten, interieur, glaswerk, ...schermen.beelden, ...deuren.beelden, ...lampen.beelden);
  const groep = new THREE.Group().add(wielen.beeld, bak);
  return {
    groep,
    /** Midden van de voorkant op de weg. */
    zetOp({ x, y, z, hoek }: Stand) {
      groep.position.set(x, y, z);
      groep.rotation.y = -hoek;
    },
    rol: wielen.zet,
    zetDeuren: deuren.zet,
    /** Van 0 tot 1; de kant van de stoep zakt. */
    kniel(deel: number) {
      bak.rotation.z = (-deel * KNIEL_M) / (2 * BINNEN);
      bak.position.y = (-deel * KNIEL_M) / 2;
    },
    zetLamp: (naam: Lampnaam, sterkte: number) => lampen.zet(naam, sterkte),
    toon: (tekst: Bustekst) => schermen.toon(tekst),
    /** Laat het binnenwerk weg als niemand het kan zien. */
    zetAfstand: (meter: number) => void (interieur.visible = meter < BINNEN_ZICHT_M),
    opruimen() {
      for (const deel of [wielen, deuren, lampen, schermen]) deel.opruimen();
      groep.removeFromParent();
    },
  };
}
export type Bus = ReturnType<typeof bouwBus>;
