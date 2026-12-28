import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';
import type { Fietstype } from '../typen';
import { vormGeparkeerd } from '../vorm/geparkeerd';
import { FIETSSOORTEN } from '../vorm/soorten';
import { vormVeraf, vormVerst } from '../vorm/veraf';
import { gootstand, zetMatrix, type Goothouding } from './rekken';
import type { Rekplek } from './opstelling';

/** Zoveel fietsen zie je hooguit tot in detail; daarna komt een groep eenvoudige, en de rest is een silhouet. */
const DICHTBIJ = 8;
const EENVOUDIG = 44;
const DICHTBIJ_M = 6;
const EENVOUDIG_M = 14;
const OPNIEUW_M = 0.6;
/** Vanaf hier zie je van buiten alleen nog de voorste fietsen. */
const VERAF_M = 30;
/** In een grote zaal krijgt alles verderop dan dit de lichtste vorm. */
const SILHOUET_M = 10;

export interface Geparkeerd {
  id: string;
  type: Fietstype;
  kleur: string;
  houding: Goothouding;
}

type Reekssoort = 'stadsfiets' | 'sportfiets' | 'moederfiets';
const SOORTEN: readonly Reekssoort[] = ['stadsfiets', 'sportfiets', 'moederfiets'];

/** Verdeelt fietsen over de plekken. Vooraan en onderin is het het drukst, net als in het echt. */
export function verdeelFietsen(plekken: readonly Rekplek[], bezetting: number, toeval: () => number): Geparkeerd[] {
  const verst = Math.max(1, ...plekken.map(({ stand }) => -stand.z));
  return plekken.flatMap((plek): Geparkeerd[] => {
    const [kans, soort, tint] = [toeval(), toeval(), toeval()];
    const druk = bezetting + (1 - bezetting) * 0.5 * (0.5 + plek.stand.z / verst) - (plek.boven ? 0.12 : -0.06);
    if (bezetting <= 0 || (bezetting < 1 && kans > druk)) return [];
    const type = soort < 0.74 ? 'stadsfiets' : 'sportfiets';
    const { kleuren } = FIETSSOORTEN[type];
    // De meeste fietsen in een stalling zijn gewoon zwart.
    const kleur = tint < 0.45 ? '#17191b' : kleuren[Math.floor(((tint - 0.45) / 0.55) * kleuren.length)]!;
    return [{ id: plek.id, type, kleur, houding: gootstand(plek, 0) }];
  });
}

/** Stuk van een grote zaal; wat buiten beeld ligt, wordt niet getekend. */
export interface Zone {
  van: readonly [x: number, z: number];
  tot: readonly [x: number, z: number];
}

const inZone = ({ van, tot }: Zone, { x, z }: { x: number; z: number }) => x >= van[0] && x <= tot[0] && z >= van[1] && z <= tot[1];

interface Reeks {
  dichtbij: THREE.InstancedMesh;
  veraf: THREE.InstancedMesh;
}

const [MATRIX, KLEUR] = [new THREE.Matrix4(), new THREE.Color()];

function voeg(naar: THREE.InstancedMesh, fiets: Geparkeerd) {
  if (naar.count >= naar.instanceMatrix.count) return;
  naar.setMatrixAt(naar.count, zetMatrix(MATRIX, fiets.houding));
  naar.setColorAt(naar.count, KLEUR.set(fiets.kleur));
  naar.count++;
}

function klaar(deel: THREE.InstancedMesh) {
  deel.instanceMatrix.needsUpdate = true;
  if (deel.instanceColor) deel.instanceColor.needsUpdate = true;
}

/** Van dichtbij naar ver, over alle soorten samen: zo blijft het aantal driehoeken overal gelijk. */
const rangschik = (fietsen: readonly Afstand[]) => [...fietsen].sort((a, b) => a.m - b.m);

interface Afstand {
  fiets: Geparkeerd;
  m: number;
}

function maakReeks(groep: THREE.Group, vorm: THREE.BufferGeometry, materiaal: THREE.Material, ruimte: number) {
  const deel = new THREE.InstancedMesh(vorm, materiaal, Math.max(1, ruimte));
  deel.frustumCulled = false;
  deel.count = 0;
  groep.add(deel);
  return deel;
}

/** De lichtste fietsen van een grote zaal, per zone: zo valt alles wat achter je staat vanzelf af. */
function maakVerte(groep: THREE.Group, materiaal: THREE.Material, zones: readonly Zone[], eerste: readonly Geparkeerd[]) {
  if (zones.length === 0) return null;
  const vorm = vormVerst('stadsfiets');
  const delen = zones.map((zone) => {
    const deel = maakReeks(groep, vorm, materiaal, eerste.filter(({ houding }) => inZone(zone, houding)).length);
    const doos = new THREE.Box3(new THREE.Vector3(zone.van[0], 0, zone.van[1]), new THREE.Vector3(zone.tot[0], 3, zone.tot[1]));
    deel.boundingSphere = doos.getBoundingSphere(new THREE.Sphere());
    deel.frustumCulled = true;
    return deel;
  });
  const welke = new Map(eerste.map(({ id, houding }) => [id, delen[zones.findIndex((zone) => inZone(zone, houding))]]));
  return { delen, bij: ({ id }: Geparkeerd) => welke.get(id) };
}

/** Honderden fietsen in hooguit zeven tekenopdrachten; in een grote zaal komt er één per zone bij. */
export function maakVulling(materiaal: THREE.Material, eerste: readonly Geparkeerd[], zones: readonly Zone[] = []) {
  const groep = new THREE.Group();
  let fietsen = eerste;
  let laatst: Plaats | null = null;
  const reeks = (vorm: THREE.BufferGeometry, ruimte: number) => maakReeks(groep, vorm, materiaal, ruimte);
  const aantal = (soort: Reekssoort) => eerste.filter(({ type }) => type === soort).length;
  const verte = maakVerte(groep, materiaal, zones, eerste);
  const silhouet = reeks(vormVeraf('stadsfiets', 0), eerste.length);
  const reeksen = new Map<Fietstype, Reeks>(SOORTEN.filter((soort) => aantal(soort) > 0).map((soort) => [soort, {
    dichtbij: reeks(vormGeparkeerd(soort), Math.min(DICHTBIJ, aantal(soort))),
    veraf: reeks(vormVeraf(soort, 1), Math.min(DICHTBIJ + EENVOUDIG, aantal(soort))),
  }]));
  const delen = [silhouet, ...[...reeksen.values()].flatMap(({ dichtbij, veraf }) => [dichtbij, veraf]), ...(verte?.delen ?? [])];

  function verdeel(ik: Plaats) {
    laatst = { ...ik };
    groep.visible = !!verte || ik.z < VERAF_M * 2;
    for (const deel of delen) deel.count = 0;
    const bij: Afstand[] = [];
    for (const fiets of fietsen) {
      const m = Math.hypot(fiets.houding.x - ik.x, fiets.houding.z - ik.z);
      const licht = m > SILHOUET_M ? verte?.bij(fiets) : undefined;
      if (licht) voeg(licht, fiets);
      else bij.push({ fiets, m });
    }
    rangschik(bij).forEach(({ fiets, m }, i) => {
      const soort = reeksen.get(fiets.type);
      if (soort && i < DICHTBIJ && m < DICHTBIJ_M) voeg(soort.dichtbij, fiets);
      else if (soort && i < DICHTBIJ + EENVOUDIG && m < EENVOUDIG_M) voeg(soort.veraf, fiets);
      else if (verte || ik.z < VERAF_M || fiets.houding.z > -15) voeg(silhouet, fiets);
    });
    delen.forEach(klaar);
  }

  return {
    groep,
    /** Er kan een fiets weg of terug, maar nooit meer dan waar we mee begonnen. */
    zet(nieuw: readonly Geparkeerd[]) {
      fietsen = nieuw;
      if (laatst) verdeel(laatst);
    },
    ververs(ik: Plaats) {
      if (!laatst || Math.hypot(ik.x - laatst.x, ik.z - laatst.z) > OPNIEUW_M) verdeel(ik);
    },
    opruimen() {
      groep.traverse((deel) => {
        if (!(deel instanceof THREE.InstancedMesh)) return;
        deel.geometry.dispose();
        deel.dispose();
      });
    },
  };
}
