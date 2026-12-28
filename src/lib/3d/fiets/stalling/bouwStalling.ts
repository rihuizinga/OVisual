import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Bedienbaar, Hindernis, Plaats, Vloer } from '../../wereld/typen';
import { ligtIn } from '../../spoor/wereld';
import type { Rijdbaar } from '../typen';
import { maakBouwsel } from '../vorm/bouwsel';
import { maakFietsmateriaal } from '../vorm/materiaal';
import { stallingdingen } from './bediening';
import { hangBorden, maakBorden, type Vrij } from './borden';
import { maakOpstelling, PAD_M, rechthoek, VOORZONE_M, type Maat, type Opstelling, type Rekplek } from './opstelling';
import { maakBovengoten } from './goten';
import { bouwRekken, gootstand, type Goothouding } from './rekken';
import { bouwSchil } from './schil';
import { maakVulling, verdeelFietsen, type Geparkeerd, type Zone } from './vulling';

interface Vulkeuze {
  /** Geeft een getal van 0 tot 1; steeds dezelfde reeks geeft steeds dezelfde stalling. */
  toeval: () => number;
  /** Deel van de plekken dat bezet is, van 0 tot 1. */
  bezetting: number;
  /** Alleen waar volgens een bron echt fietsen te huur zijn. */
  huur?: boolean;
}

export interface Stallingopzet extends Maat, Vulkeuze {
  /** Mag je over het hoofdpad fietsen? Zonder bron: nee, dan loop je met de fiets aan de hand. */
  fietsenMag?: boolean;
}

/** Alles aan een stalling behalve de fietsen in de rekken: zo delen een gewone en een grote stalling dezelfde werking. */
export interface Ruimte {
  opstelling: Opstelling;
  /** Vaste vormen, zonder de bovengoten. */
  vast: THREE.Object3D[];
  goten: { delen: readonly THREE.Object3D[]; zet: (plek: Rekplek, uit: number) => void; opruimen?: () => void };
  borden: ReturnType<typeof maakBorden>;
  /** Zonder de losse fietsen; daar loop je ook niet doorheen. */
  hindernissen: readonly Hindernis[];
  los: readonly Geparkeerd[];
  dingen: Bedienbaar[];
  omtrek: Punt[];
  /** Als er meer is dan één vlakke vloer. */
  vloeren?: Vloer[];
  /** Alleen in een grote zaal. */
  zones?: readonly Zone[];
  rijdbaar: (hindernissen: readonly Hindernis[]) => Rijdbaar;
  /** Hier staat je eigen fiets de eerste keer. */
  begin?: string;
  ververs?: (ik: Plaats) => void;
}

export interface Stallingplek extends Rekplek {
  vrij: boolean;
}

const GOOT_PER_S = 0.75;
const MENS_M = 0.05;

/** Fietsen die niet in een rek passen, en huurfietsen, staan los in de voorste zone. */
function losseFietsen({ breed }: Maat, huur: boolean): Geparkeerd[] {
  const uit: Geparkeerd[] = [];
  const los = (id: string, x: number, z: number, type: Geparkeerd['type'], kleur: string) =>
    uit.push({ id, type, kleur, houding: { x, y: 0, z, hoek: 0, stijging: 0 } });
  const kleuren = ['#20262b', '#6f8f86', '#2e4a63', '#8a5a44', '#4c5d44'];
  for (let x = PAD_M + 1, i = 0; x < breed / 2 - 0.6 && i < 5; x += 1.05, i++) {
    los(`los ${i + 1}`, x, -VOORZONE_M + 1.35, 'moederfiets', kleuren[i]!);
  }
  if (huur) for (let i = 0; i < 6; i++) {
    const x = -PAD_M - 0.6 - i * 0.5;
    if (x > -breed / 2 + 3.2) los(`huur ${i + 1}`, x, -VOORZONE_M + 1.35, 'stadsfiets', '#e8b51c');
  }
  return uit;
}

const omFiets = ({ houding: { x, z, hoek } }: Geparkeerd): Hindernis => {
  const [dx, dz] = Math.abs(Math.sin(hoek)) > 0.7 ? [0.95, 0.2] : [0.2, 0.95];
  return { vlak: rechthoek(x - dx, z - dz, x + dx, z + dz), van: 0, tot: 1.2 };
};

/** Houdt bij welke goot uitgetrokken is en laat hem rustig schuiven. */
function maakGootbeweging(goten: Pick<Ruimte['goten'], 'zet'>, plekken: ReadonlyMap<string, Rekplek>) {
  const standen = new Map<string, { nu: number; doel: number }>();
  return {
    trek(id: string, uit: boolean) {
      if (plekken.get(id)?.boven) standen.set(id, { nu: standen.get(id)?.nu ?? 0, doel: uit ? 1 : 0 });
    },
    uit: (id: string) => standen.get(id)?.nu ?? 0,
    beweegt: () => [...standen.values()].some(({ nu, doel }) => nu !== doel),
    ververs(sec: number) {
      for (const [id, stand] of standen) {
        if (stand.nu === stand.doel) continue;
        const stap = GOOT_PER_S * sec;
        stand.nu = stand.doel > stand.nu ? Math.min(stand.doel, stand.nu + stap) : Math.max(stand.doel, stand.nu - stap);
        goten.zet(plekken.get(id)!, stand.nu);
        if (stand.nu === 0) standen.delete(id);
      }
    },
  };
}

function bouwVast(maat: Maat, opstelling: ReturnType<typeof maakOpstelling>, materiaal: THREE.Material) {
  const b = maakBouwsel();
  const hindernissen = [...bouwSchil(b, maat, opstelling), ...bouwRekken(b, opstelling)];
  const mesh = new THREE.Mesh(b.klaar(), materiaal);
  mesh.castShadow = mesh.receiveShadow = true;
  return { mesh, hindernissen };
}

function maakRijdbaar({ breed, diep }: Maat, hindernissen: readonly Hindernis[], fietsenMag: boolean): Rijdbaar {
  const lopen = { soort: 'voetgebied', hoogte: 0 } as const;
  const rijden = { soort: 'fietspad', hoogte: 0 } as const;
  return ({ x, y, z }) => {
    if (Math.abs(x) > breed / 2 - MENS_M || z > 0 || z < -diep || Math.abs(y) > 1) return null;
    if (hindernissen.some(({ vlak }) => ligtIn([x, z], vlak))) return null;
    return fietsenMag && Math.abs(x) < PAD_M ? rijden : lopen;
  };
}

/** Wie er waar staat. Jouw eigen fiets hoort hier niet bij: die tekent `maakMijnFiets`. */
function maakBezetting(eerste: readonly Geparkeerd[], plekken: readonly Rekplek[], bijWijziging: (fietsen: readonly Geparkeerd[]) => void) {
  let fietsen = [...eerste];
  const gereserveerd = new Set<string>();
  const vol = () => new Set([...fietsen.map(({ id }) => id), ...gereserveerd]);
  let bezet = vol();
  const lijst = () => plekken.map((plek): Stallingplek => ({ ...plek, vrij: !bezet.has(plek.id) }));
  // In een grote stalling zijn het er duizenden, en er wordt elk beeld naar gevraagd.
  let nu = lijst();
  return {
    plekken: () => nu,
    isVrij: (id: string) => !bezet.has(id),
    fietsen: () => fietsen,
    staat: (id: string) => fietsen.some((fiets) => fiets.id === id),
    vrijPerGang() {
      const uit = new Map<string, Vrij>();
      for (const { gang, id, boven } of plekken) {
        const tel = uit.get(gang) ?? { boven: 0, onder: 0 };
        if (!bezet.has(id)) tel[boven ? 'boven' : 'onder']++;
        uit.set(gang, tel);
      }
      return uit;
    },
    /** Haalt een geparkeerde fiets weg, of zet er een neer. */
    zet(id: string, fiets: Geparkeerd | null, houdVrij = false) {
      fietsen = fietsen.filter((ander) => ander.id !== id);
      if (fiets) fietsen.push(fiets);
      if (houdVrij) gereserveerd.add(id);
      else gereserveerd.delete(id);
      bezet = vol();
      nu = lijst();
      bijWijziging(fietsen);
    },
  };
}

/** Zet de fietsen in een ruimte en houdt bij wat er vrij is. */
export function maakStalling(
  ruimte: Ruimte, materiaal: ReturnType<typeof maakFietsmateriaal>, { toeval, bezetting, huur = false }: Vulkeuze,
) {
  const { opstelling, vast, goten, borden, los, dingen, omtrek, zones, begin } = ruimte;
  const groep = new THREE.Group();
  groep.name = 'fietsenstalling';
  const hindernissen = [...ruimte.hindernissen, ...los.map(omFiets)];
  const beweging = maakGootbeweging(goten, new Map(opstelling.plekken.map((plek) => [plek.id, plek])));
  const eerste = [...verdeelFietsen(opstelling.plekken, bezetting, toeval), ...los];
  const vulling = maakVulling(materiaal.materiaal, eerste, zones);
  groep.add(...vast, ...goten.delen, borden.mesh, vulling.groep);
  const wie = maakBezetting(eerste, opstelling.plekken, (fietsen) => {
    vulling.zet(fietsen);
    borden.zetVrij(wie.vrijPerGang());
  });
  borden.zetVrij(wie.vrijPerGang());
  const vloeren: Vloer[] = ruimte.vloeren ?? [{ id: 'fietsenstalling', soort: 'hal', vlak: omtrek, hoogte: () => 0 }];

  return {
    groep, vloeren, hindernissen, bedienbaar: dingen, huur, begin,
    rijdbaar: ruimte.rijdbaar(hindernissen),
    /** Alle plekken in de rekken, met of ze nu vrij zijn. */
    get plekken() {
      return wie.plekken();
    },
    isVrij: wie.isVrij,
    /** Haalt de fiets van een ander weg en houdt de plek vast voor jou, of geeft hem weer vrij. */
    reserveer: (id: string, aan: boolean) => wie.zet(id, null, aan),
    /** Losse huurfietsen die er nu staan; `leen` haalt er een weg en `brengTerug` zet hem weer neer. */
    huurfietsen: () => los.filter(({ id }) => id.startsWith('huur') && wie.staat(id)),
    leen: (id: string) => wie.zet(id, null),
    brengTerug: (id: string) => wie.zet(id, eerste.find((fiets) => fiets.id === id) ?? null),
    /** De fietsen van anderen die er nu staan. */
    vanAnderen: () => wie.fietsen().filter(({ id }) => !id.startsWith('huur')),
    /** Trekt een bovengoot naar beneden of duwt hem terug. */
    trekGoot: beweging.trek,
    gootUit: beweging.uit,
    /** Stand van een fiets op deze plek, ook als de goot onderweg is. */
    houding: (plek: Rekplek): Goothouding => gootstand(plek, beweging.uit(plek.id)),
    zetLampen: (sterkte: number) => materiaal.zetStrooilicht(0.13 + 0.13 * sterkte),
    beweegt: beweging.beweegt,
    ververs(sec: number, ik: Plaats) {
      beweging.ververs(sec);
      vulling.ververs(ik);
      ruimte.ververs?.(ik);
    },
    opruimen() {
      groep.removeFromParent();
      vulling.opruimen();
      borden.opruimen();
      goten.opruimen?.();
      for (const deel of [...vast, ...goten.delen]) if (deel instanceof THREE.Mesh) (deel.geometry as THREE.BufferGeometry).dispose();
      for (const deel of goten.delen) if (deel instanceof THREE.InstancedMesh) deel.dispose();
      materiaal.materiaal.dispose();
    },
  };
}

export type Stalling = ReturnType<typeof maakStalling>;

/** Materiaal voor fietsen en alles eromheen, in het licht van een stalling. */
export function maakStallingstof() {
  const materiaal = maakFietsmateriaal(0.42);
  materiaal.zetLicht(1);
  return materiaal;
}

/**
 * Fietsenstalling in eigen maten: de open voorkant ligt op z = 0, naar binnen is negatief, x = 0 is het midden.
 * Wie hem neerzet, draait en schuift hem met `plaatsStalling`.
 */
export function bouwStalling(opzet: Stallingopzet): Stalling {
  const { huur = false, fietsenMag = false, breed, diep } = opzet;
  const opstelling = maakOpstelling(opzet);
  const materiaal = maakStallingstof();
  const vast = bouwVast(opzet, opstelling, materiaal.materiaal);
  const { goten, zet } = maakBovengoten(opstelling.plekken, materiaal.materiaal);
  const gangen = opstelling.gangen.slice(0, 16);
  return maakStalling({
    opstelling, vast: [vast.mesh], hindernissen: vast.hindernissen, goten: { delen: [goten], zet },
    borden: maakBorden(hangBorden(opzet, gangen, huur), gangen),
    los: losseFietsen(opzet, huur),
    dingen: stallingdingen(opzet),
    omtrek: rechthoek(-breed / 2, -diep, breed / 2, 0),
    rijdbaar: (hindernissen) => maakRijdbaar(opzet, hindernissen, fietsenMag),
  }, materiaal, opzet);
}
