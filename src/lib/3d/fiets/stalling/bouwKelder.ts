import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Hindernis, Vloer } from '../../wereld/typen';
import type { Rijdbaar } from '../typen';
import { maakBouwsel, type Bouwsel, type Stof } from '../vorm/bouwsel';
import { maakStalling, maakStallingstof, type Ruimte, type Stalling, type Stallingopzet } from './bouwStalling';
import { bouwZones, maakZones } from './bouwZaal';
import type { Greep } from './goten';
import { wandvlak, type Zijde } from './omtrek';
import { maakRijen, rechthoek, type Blok, type Zuil } from './opstelling';
import { omRek } from './rekken';
import { vlakte } from './rijroute';
import { WAND } from './schil';
import type { Geparkeerd } from './vulling';

/** Zoveel gangen horen bij één zone. */
const PER_ZONE = 3;
/** Zo breed is een glazen paneel ongeveer. */
const PANEEL_M = 1.2;
const VOEL_M = 0.05;

/** Een stalling met een vlak, laag plafond, gladde wanden en een eigen toegang. Maten zoals bij `Zaal`. */
export interface Kelder {
  hal: Punt[];
  hoog: number;
  /** Omtrek van het vlakke plafond, als dat kleiner is dan de hal, en ronde openingen erin. */
  plafond?: Punt[];
  gaten?: readonly Zuil[];
  /** Afwerking; zonder is het grijs beton met donkere zuilen en blauwe grepen. */
  stijl?: { vloer: Stof; plafond: Stof; zuil: Stof; greep: Greep };
  /** Glad groen glas, en gewone wanden. */
  glas: readonly Zijde[];
  wanden: readonly Zijde[];
  blokken: readonly Blok[];
  zuilen: readonly Zuil[];
  lampen: readonly Zijde[];
  los: readonly Geparkeerd[];
  borden: Ruimte['borden'];
  /** Alle vloeren, met de hal voorop. */
  vloeren: Vloer[];
  /** Wat erbij hoort, zoals de trap; geeft terug waar je niet doorheen kunt. */
  erbij: (b: Bouwsel) => Hindernis[];
}

type Paneelstof = 'melkglas' | 'wand' | 'staal' | 'wit';

const GEWOON: NonNullable<Kelder['stijl']> = { vloer: 'gietvloer', plafond: 'plafond', zuil: 'kunststof', greep: 'diepblauw' };

/** Vlak plafond met ronde gaten, van onderen te zien. */
function hangPlafond(b: Bouwsel, omtrek: readonly Punt[], gaten: readonly Zuil[], hoog: number, stof: Stof) {
  const vorm = new THREE.Shape(omtrek.map(([x, z]) => new THREE.Vector2(x, z)));
  vorm.holes.push(...gaten.map(({ plek: [x, z], straal }) => new THREE.Path().absarc(x, z, straal, 0, Math.PI * 2, true)));
  b.vorm(new THREE.ShapeGeometry(vorm, 24).rotateX(Math.PI / 2).translate(0, hoog, 0), stof);
}

/** Wand van gladde panelen op een metalen plint, tussen twee hoogtes. */
export function bouwPanelen(b: Bouwsel, zijde: Zijde, [onder, boven]: readonly [number, number], stof: Paneelstof): Hindernis {
  const { van, tot } = zijde;
  const [dx, dz] = [tot[0] - van[0], tot[1] - van[1]];
  const [lang, hoek] = [Math.hypot(dx, dz), -Math.atan2(dz, dx)];
  const aantal = Math.max(1, Math.round(lang / PANEEL_M));
  const zet = (breed: number, hoog: number, dik: number, y: number, deel: number) => new THREE.BoxGeometry(breed, hoog, dik)
    .rotateY(hoek).translate(van[0] + dx * deel, y, van[1] + dz * deel);
  for (let i = 0; i < aantal; i++) b.vorm(zet(lang / aantal - 0.012, boven - onder, 0.08, (onder + boven) / 2, (i + 0.5) / aantal), stof);
  b.vorm(zet(lang, boven - onder, 0.05, (onder + boven) / 2, 0.5), 'kunststof');
  b.vorm(zet(lang, 0.14, 0.11, onder + 0.07, 0.5), 'staal');
  return wandvlak(zijde, WAND, boven);
}

function bouwHal(b: Bouwsel, { hal, hoog, glas, wanden, zuilen, lampen, plafond = hal, gaten = [], stijl = GEWOON }: Kelder): Hindernis[] {
  vlakte(b, hal, 0, stijl.vloer);
  hangPlafond(b, plafond, gaten, hoog, stijl.plafond);
  for (const { van, tot } of lampen) {
    const lang = tot[0] - van[0];
    // Losse armaturen achter elkaar, met een stukje ertussen.
    for (let x = van[0] + 0.8; x < van[0] + lang; x += 2.4) b.doos([x, hoog - 0.04, -van[1]], [1.5, 0.05, 0.14], 'lamp');
  }
  return [
    ...glas.map((zijde) => bouwPanelen(b, zijde, [0, hoog], 'melkglas')),
    ...wanden.map((zijde) => bouwPanelen(b, zijde, [0, hoog], 'wand')),
    ...zuilen.map(({ plek: [x, z], straal }): Hindernis => {
      b.buis([x, 0, -z], [x, hoog, -z], straal, stijl.zuil, 18);
      b.buis([x, hoog - 0.16, -z], [x, hoog, -z], straal + 0.006, 'wit', 18);
      return { vlak: rechthoek(x - straal, z - straal, x + straal, z + straal), van: 0, tot: hoog };
    }),
  ];
}

const maakRijdbaar = (vloeren: readonly Vloer[]) => (hindernissen: readonly Hindernis[]): Rijdbaar => ({ x, y, z }) => {
  const vloer = vloeren.find(({ vlak }) => ligtIn([x, z], vlak));
  if (!vloer || vloer.soort === 'trap') return null;
  const hoogte = vloer.hoogte(x, z);
  if (Math.abs(y - hoogte) > 1) return null;
  if (hindernissen.some(({ vlak }) => ligtIn([x, z], vlak) || ligtIn([x + VOEL_M, z + VOEL_M], vlak))) return null;
  return { soort: 'voetgebied', hoogte };
};

/** Donkere banen op de vloer, onder de rekken. */
function legBanen(b: Bouwsel, { rekken }: ReturnType<typeof maakRijen>) {
  for (const { van, tot, voor, achter } of rekken) {
    b.doos([(van + tot) / 2, 0.002, -(voor + achter) / 2], [tot - van + 0.5, 0.004, Math.abs(achter - voor) + 0.05], 'grijsvloer');
  }
}

/** Werkt verder precies als `bouwStalling`; je loopt er overal met de fiets aan de hand. */
export function bouwKelder(kelder: Kelder, vul: Pick<Stallingopzet, 'toeval' | 'bezetting'>): Stalling {
  const opstelling = maakRijen(kelder.blokken, kelder.zuilen);
  const stof = maakStallingstof();
  const b = maakBouwsel();
  const vast = [...bouwHal(b, kelder), ...kelder.erbij(b)];
  legBanen(b, opstelling);
  const zones = maakZones(opstelling, PER_ZONE);
  const rekken = bouwZones(opstelling, zones, stof.materiaal, (kelder.stijl ?? GEWOON).greep);
  return maakStalling({
    opstelling, zones, dingen: [], omtrek: kelder.hal, vloeren: kelder.vloeren,
    vast: [new THREE.Mesh(b.klaar(), stof.materiaal), ...rekken.frames],
    goten: { delen: rekken.goten, zet: rekken.zet, opruimen: rekken.opruimen },
    borden: kelder.borden,
    hindernissen: [...vast, ...opstelling.rekken.map((rek) => omRek(rek, true))],
    los: kelder.los,
    rijdbaar: maakRijdbaar(kelder.vloeren),
    ververs: rekken.ververs,
  }, stof, vul);
}

/** Een balk tussen twee punten in de lucht, bijvoorbeeld langs een trap. */
export function schuineBalk(
  b: Bouwsel, van: THREE.Vector3, tot: THREE.Vector3, [breed, hoog]: readonly [number, number], stof: Stof,
) {
  const lang = van.distanceTo(tot);
  const kijk = new THREE.Matrix4().lookAt(van, tot, new THREE.Vector3(0, 1, 0));
  const vorm = new THREE.BoxGeometry(breed, hoog, lang).applyMatrix4(kijk);
  b.vorm(vorm.translate((van.x + tot.x) / 2, (van.y + tot.y) / 2, (van.z + tot.z) / 2), stof);
}
