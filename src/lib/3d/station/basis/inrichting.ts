import * as THREE from 'three';
import type { Werk } from '../../navigatie/werk';
import type { Plaats } from '../../wereld/typen';
import type { Vorm } from './vormen';

/** Zitplaats op een meubel, in de maten van het meubel zelf; je kijkt naar voren (+z). */
export interface Zitje {
  x: number;
  y: number;
  z: number;
}

/** Los onderdeel dat vaak terugkomt. De voorkant kijkt naar +z, de voet staat op y = 0. */
export interface Meubel {
  dichtbij: Vorm;
  /** Eenvoudige vorm voor op afstand; zonder deze blijft de fijne vorm staan. */
  ver?: Vorm;
  glas?: Vorm;
  /** Breedte en diepte van wat in de weg staat; leeg als je er onderdoor of langs kunt. */
  voet?: readonly [breed: number, diep: number];
  hoogte: number;
  zitjes?: readonly Zitje[];
  /** Tot deze afstand staat de fijne vorm er; standaard 26 meter. */
  fijnTot?: number;
  /** Zo ver is het nog te zien, in meters. */
  zicht?: number;
}

export interface Plaatsing extends Plaats {
  naam: string;
  /** Kijkrichting in het stelsel van het station, in radialen; 0 is tegen `langs` in, rechtsom. */
  hoek: number;
}

export interface Inrichting {
  groep: THREE.Group;
  /**
   * Kiest fijn of grof; alleen als je merkbaar verplaatst bent of als er een deel in of uit beeld gaat. `grof` is hoe ver je
   * buiten staat: van ver zie je geen meubels binnen.
   */
  ververs: (ik: Plaats, beeld?: { diep: boolean; grof?: 0 | 1 | 2 }) => void;
}

const DICHTBIJ_M = 26;
/** Alleen tot hier geeft een meubel zijn fijne schaduw; verder weg zie je het verschil met de eenvoudige vorm niet. */
const FIJNE_SCHADUW_M = 8;
/** Verder weg blijft alleen de zachte vlek op de vloer over. */
const SCHADUW_TOT_M = 45;
/** Zo ver te zien, als het onderdeel zelf niets zegt; wat verder te zien moet zijn, staat buiten. */
const [ZICHT_M, BUITEN_ZICHT_M] = [170, 100];
const matrix = new THREE.Matrix4();

const stand = ({ x, y, z, hoek }: Plaatsing) => matrix.makeRotationY(Math.PI - hoek).setPosition(x, y, z);

function maakReeks(vormen: readonly Vorm[], aantal: number, materiaal: THREE.Material) {
  const punten = vormen.reduce((som, vorm) => som + vorm.getAttribute('position').count, 0);
  const index = vormen.reduce((som, vorm) => som + vorm.index!.count, 0);
  const reeks = new THREE.BatchedMesh(aantal, punten, index, materiaal);
  reeks.receiveShadow = true;
  reeks.sortObjects = false;
  return reeks;
}

interface Lid {
  id: number;
  plek: Plaatsing;
  fijn: boolean;
  zichtbaar: boolean;
  afstand: number;
}

/**
 * Tekent de schaduw van wat verder weg staat met de eenvoudige vorm, en van ver helemaal niet.
 * Een rij poortjes kost anders in de schaduw meer dan in beeld.
 */
function metLichteSchaduw(reeks: THREE.BatchedMesh, leden: readonly Lid[], ids: ReadonlyMap<string, { fijn: number; grof: number }>) {
  const wissel = (vorm: 'fijn' | 'grof') => {
    for (const { id, plek, fijn, zichtbaar, afstand } of leden) {
      if (!zichtbaar) continue;
      if (fijn && afstand > FIJNE_SCHADUW_M) reeks.setGeometryIdAt(id, ids.get(plek.naam)![vorm]);
      if (afstand > SCHADUW_TOT_M) reeks.setVisibleAt(id, vorm === 'fijn');
    }
  };
  const [voor, na] = [reeks.onBeforeShadow, reeks.onAfterShadow];
  reeks.onBeforeShadow = (...rest) => {
    wissel('grof');
    voor.apply(reeks, rest);
  };
  reeks.onAfterShadow = (...rest) => {
    na.apply(reeks, rest);
    wissel('fijn');
  };
}

/** Zet alle meubels van een laag in één tekenopdracht, met een eenvoudige vorm op afstand. */
export function* bouwInrichting(
  catalogus: Record<string, Meubel>,
  plaatsingen: readonly Plaatsing[],
  lak: THREE.Material,
  glas: THREE.Material,
  diepGrens = -Infinity,
): Werk<Inrichting> {
  const groep = new THREE.Group();
  const namen = [...new Set(plaatsingen.map(({ naam }) => naam))];
  if (namen.length === 0) return { groep, ververs: () => {} };
  const vormen = namen.flatMap((naam) => [catalogus[naam]!.dichtbij, catalogus[naam]!.ver ?? catalogus[naam]!.dichtbij]);
  const reeks = maakReeks(vormen, plaatsingen.length, lak);
  reeks.castShadow = true;
  const ids = new Map<string, { fijn: number; grof: number }>();
  for (const naam of namen) {
    const { dichtbij, ver } = catalogus[naam]!;
    const fijn = reeks.addGeometry(dichtbij);
    ids.set(naam, { fijn, grof: ver ? reeks.addGeometry(ver) : fijn });
    yield;
  }
  const leden = plaatsingen.map((plek): Lid => {
    const id = reeks.addInstance(ids.get(plek.naam)!.grof);
    reeks.setMatrixAt(id, stand(plek));
    return { id, plek, fijn: false, zichtbaar: true, afstand: Infinity };
  });
  metLichteSchaduw(reeks, leden, ids);
  groep.add(reeks);

  const metGlas = plaatsingen.filter(({ naam }) => catalogus[naam]!.glas);
  if (metGlas.length > 0) {
    const soorten = [...new Set(metGlas.map(({ naam }) => naam))];
    const ruiten = maakReeks(
      soorten.map((naam) => catalogus[naam]!.glas!),
      metGlas.length,
      glas,
    );
    const glasId = new Map(soorten.map((naam) => [naam, ruiten.addGeometry(catalogus[naam]!.glas!)]));
    for (const plek of metGlas) ruiten.setMatrixAt(ruiten.addInstance(glasId.get(plek.naam)!), stand(plek));
    groep.add(ruiten);
  }

  let [vorige, vorigeDiep, vorigeGrof]: [Plaats | null, boolean, number] = [null, true, 0];
  return {
    groep,
    ververs(ik, { diep: metDiep, grof = 0 } = { diep: true }) {
      const gelijk = vorigeDiep === metDiep && vorigeGrof === grof;
      if (vorige && gelijk && Math.hypot(ik.x - vorige.x, ik.y - vorige.y, ik.z - vorige.z) < 2) return;
      [vorige, vorigeDiep, vorigeGrof] = [{ ...ik }, metDiep, grof];
      for (const lid of leden) {
        const afstand = Math.hypot(lid.plek.x - ik.x, (lid.plek.y - ik.y) * 2, lid.plek.z - ik.z);
        const { zicht, fijnTot = DICHTBIJ_M } = catalogus[lid.plek.naam]!;
        const fijn = afstand < fijnTot;
        const inBeeld = afstand < (zicht ?? ZICHT_M) && (grof < 2 || (zicht ?? 0) >= BUITEN_ZICHT_M);
        const zichtbaar = inBeeld && (metDiep || lid.plek.y > diepGrens);
        if (fijn !== lid.fijn) reeks.setGeometryIdAt(lid.id, fijn ? ids.get(lid.plek.naam)!.fijn : ids.get(lid.plek.naam)!.grof);
        if (zichtbaar !== lid.zichtbaar) reeks.setVisibleAt(lid.id, zichtbaar);
        Object.assign(lid, { fijn, zichtbaar, afstand });
      }
      groep.visible = leden.some(({ zichtbaar }) => zichtbaar);
    },
  };
}
