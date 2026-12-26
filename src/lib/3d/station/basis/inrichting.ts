import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';
import { tekenvel } from './tekenvel';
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

const DICHTBIJ_M = 26;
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

/** Zachte donkere vlek op de vloer onder elk meubel; zonder die vlek lijkt alles te zweven. */
function bouwVlekken(catalogus: Record<string, Meubel>, plaatsingen: readonly Plaatsing[]): THREE.InstancedMesh | null {
  const metVoet = plaatsingen.filter(({ naam }) => catalogus[naam]!.voet);
  if (metVoet.length === 0) return null;
  const map = new THREE.CanvasTexture(
    tekenvel(64, 64, (stift) => {
      const verloop = stift.createRadialGradient(32, 32, 6, 32, 32, 32);
      verloop.addColorStop(0, 'rgba(0,0,0,0.62)');
      verloop.addColorStop(0.55, 'rgba(0,0,0,0.34)');
      verloop.addColorStop(1, 'rgba(0,0,0,0)');
      stift.fillStyle = verloop;
      stift.fillRect(0, 0, 64, 64);
    }),
  );
  const materiaal = new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const vlekken = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), materiaal, metVoet.length);
  const maat = new THREE.Matrix4();
  metVoet.forEach((plek, i) => {
    const [b, d] = catalogus[plek.naam]!.voet!;
    vlekken.setMatrixAt(i, stand({ ...plek, y: plek.y + 0.012 }).multiply(maat.makeScale(b * 1.35 + 0.25, 1, d * 1.35 + 0.25)));
  });
  vlekken.renderOrder = 1;
  return vlekken;
}

/** Zet alle meubels van een laag in één tekenopdracht, met een eenvoudige vorm op afstand. */
export function bouwInrichting(
  catalogus: Record<string, Meubel>,
  plaatsingen: readonly Plaatsing[],
  lak: THREE.Material,
  glas: THREE.Material,
) {
  const groep = new THREE.Group();
  const namen = [...new Set(plaatsingen.map(({ naam }) => naam))];
  if (namen.length === 0) return { groep, ververs: () => {} };
  const vormen = namen.flatMap((naam) => [catalogus[naam]!.dichtbij, catalogus[naam]!.ver ?? catalogus[naam]!.dichtbij]);
  const reeks = maakReeks(vormen, plaatsingen.length, lak);
  reeks.castShadow = true;
  const ids = new Map(
    namen.map((naam) => {
      const { dichtbij, ver } = catalogus[naam]!;
      const fijn = reeks.addGeometry(dichtbij);
      return [naam, { fijn, grof: ver ? reeks.addGeometry(ver) : fijn }];
    }),
  );
  const leden = plaatsingen.map((plek) => {
    const id = reeks.addInstance(ids.get(plek.naam)!.grof);
    reeks.setMatrixAt(id, stand(plek));
    return { id, plek, fijn: false, zichtbaar: true };
  });
  groep.add(reeks);
  const vlekken = bouwVlekken(catalogus, plaatsingen);
  if (vlekken) groep.add(vlekken);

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

  let vorige: Plaats | null = null;
  return {
    groep,
    /** Kiest fijn of grof; alleen als je merkbaar verplaatst bent. */
    ververs(ik: Plaats) {
      if (vorige && Math.hypot(ik.x - vorige.x, ik.y - vorige.y, ik.z - vorige.z) < 2) return;
      vorige = { ...ik };
      for (const lid of leden) {
        const afstand = Math.hypot(lid.plek.x - ik.x, (lid.plek.y - ik.y) * 2, lid.plek.z - ik.z);
        const { zicht = 170, fijnTot = DICHTBIJ_M } = catalogus[lid.plek.naam]!;
        const fijn = afstand < fijnTot;
        const zichtbaar = afstand < zicht;
        if (fijn !== lid.fijn) reeks.setGeometryIdAt(lid.id, fijn ? ids.get(lid.plek.naam)!.fijn : ids.get(lid.plek.naam)!.grof);
        if (zichtbaar !== lid.zichtbaar) reeks.setVisibleAt(lid.id, zichtbaar);
        Object.assign(lid, { fijn, zichtbaar });
      }
    },
  };
}
