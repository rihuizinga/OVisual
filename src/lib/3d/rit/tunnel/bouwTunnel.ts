import * as THREE from 'three';
import { ruimOp } from '../../omgeving/ruimOp';
import type { PadPlek } from '../../spoor/spoorpad';
import { herhaal } from '../../spoor/vlakken';
import type { Baan } from '../baan';
import type { Blok } from '../bouwBlok';
import { betonbeeld, vluchtbeeld } from './beelden';
import { bouwBuis, HALF_M } from './buis';
import { LAMP_Y, TUSSEN_LAMPEN_M, type Tunnelstuk } from './licht';

const [TUSSEN_BORDEN_M, TUSSEN_BEUGELS_M] = [TUSSEN_LAMPEN_M * 3, 3.5];
/** We bouwen in moten waar alles precies in past, zodat het beeld niet stokt. */
const MOOT_M = TUSSEN_BORDEN_M * 2;

export interface Tunneldeel {
  groep: THREE.Group;
  /** Bouwt één moot, de dichtstbijzijnde eerst; elk beeld aan te roepen. False als alles er staat. */
  verder: () => boolean;
  /** Hoe licht het buiten is, van 0 tot 1. */
  zetDag: (dag: number) => void;
  opruimen: () => void;
}

const maakStof = () => ({
  wand: new THREE.MeshBasicMaterial({ map: betonbeeld(), vertexColors: true, side: THREE.DoubleSide }),
  lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.1, 2.9) }),
  bord: new THREE.MeshBasicMaterial({ map: vluchtbeeld(), color: '#d8d8d8' }),
  beugel: new THREE.MeshBasicMaterial({ color: '#1b1a19' }),
});

let stof: ReturnType<typeof maakStof> | null = null;
/** Alle tunnels delen dezelfde afbeeldingen; ze blijven bewaard voor de volgende. */
const tunnelstof = () => (stof ??= maakStof());

function bouwMoot(plekOp: (langs: number) => PadPlek, stuk: Tunnelstuk, van: number, tot: number) {
  const { wand, lamp, bord, beugel } = tunnelstof();
  const { vorm, zetDag } = bouwBuis(plekOp, stuk, van, tot);
  /** Om de zoveel meter iets aan de wand; `kant` 1 is rechts van de rijrichting. */
  const aanWand = (om: number, kant: number, y: number, los: number) =>
    Array.from({ length: Math.floor((tot - van) / om) }, (_, i) => {
      const { x, z, dx, dz } = plekOp(van + (i + 0.5) * om);
      const opzij = kant * (HALF_M - los);
      return { x: x - dz * opzij, y, z: z + dx * opzij, hoek: Math.atan2(kant * dz, -kant * dx) };
    });
  const beideKanten = (om: number, y: number, los: number) => [-1, 1].flatMap((kant) => aanWand(om, kant, y, los));
  const buis = new THREE.Mesh(vorm, wand);
  // Onder de grond schijnt de zon niet naar binnen.
  buis.castShadow = true;
  const delen = [
    buis,
    herhaal(new THREE.BoxGeometry(1.1, 0.12, 0.08), lamp, beideKanten(TUSSEN_LAMPEN_M, LAMP_Y, 0.05)),
    herhaal(new THREE.PlaneGeometry(0.8, 0.4), bord, beideKanten(TUSSEN_BORDEN_M, 2.55, 0.03)),
    herhaal(new THREE.BoxGeometry(0.06, 0.95, 0.14), beugel, aanWand(TUSSEN_BEUGELS_M, -1, 1.85, 0.06)),
  ];
  return { delen, zetDag };
}

/**
 * Een betonnen tunnel om een stuk spoor, met lampen, kabels, een vluchtpad en borden. Vorm en lengte zijn een schatting. De lampen
 * schijnen niet echt: hun licht ligt al op de wand, zodat een lange tunnel weinig rekenwerk kost. `hier` is waar je nu bent.
 */
export function maakTunneldeel(plekOp: (langs: number) => PadPlek, stuk: Tunnelstuk, hier: number): Tunneldeel {
  const { van, tot } = stuk;
  const wacht = Array.from({ length: Math.ceil((tot - van) / MOOT_M) }, (_, i) => van + i * MOOT_M)
    .sort((a, b) => Math.abs(b + MOOT_M / 2 - hier) - Math.abs(a + MOOT_M / 2 - hier));
  const groep = new THREE.Group();
  const lichten: ((dag: number) => void)[] = [];
  let licht = 1;
  return {
    groep,
    verder() {
      const begin = wacht.pop();
      if (begin === undefined) return false;
      const { delen, zetDag } = bouwMoot(plekOp, stuk, begin, Math.min(tot, begin + MOOT_M));
      if (licht !== 1) zetDag(licht);
      lichten.push(zetDag);
      groep.add(...delen);
      return true;
    },
    zetDag(dag) {
      if (dag === licht) return;
      licht = dag;
      for (const zet of lichten) zet(dag);
    },
    opruimen: () => ruimOp(groep),
  };
}

/** De tunnel op de rijlijn, in meters rond zijn eigen midden. */
export function bouwTunnel(baan: Baan, stuk: Tunnelstuk, hier: number): Blok & Tunneldeel {
  const midden = baan.plek((stuk.van + stuk.tot) / 2);
  return { ...maakTunneldeel(baan.stuk(stuk.van - 200, stuk.tot + 200, midden).plekOp, stuk, hier), midden };
}
