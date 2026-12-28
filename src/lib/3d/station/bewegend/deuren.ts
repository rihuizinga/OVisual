import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import { doos, stang, voegSamen, type Drie, type Vorm } from '../basis/vormen';
import { maakDraaiwerk } from '../delft/ingang/draaideur/draaiwerk';
import { DONKERSTAAL, STAAL, WIT } from '../onderdelen/verven';

/** Glazen paneel dat opengaat als er iemand in de buurt komt. */
interface Paneel {
  v: number;
  y: number;
  u: number;
  maat: readonly [breed: number, hoog: number];
  /** Kijkrichting van de deur in graden. */
  graden: number;
  /** Schuift opzij, of draait om de kant waar hij vastzit: een kaal klapdeurtje, een stalen beugel, of een hele deur met kozijn. */
  soort: 'schuif' | 'klap' | 'beugel' | 'draai';
  kant: 1 | -1;
  bereik: number;
  /** Gaat alleen hiermee open, niet vanzelf als er iemand in de buurt komt. */
  open?: () => boolean;
  /** Draait de andere kant op, voor wie van binnen komt. */
  terug?: () => boolean;
}

interface Bezoek {
  v: number;
  u: number;
  /** Tijdstip in milliseconden tot wanneer de deur openblijft. */
  tot: number;
}

const OPEN_S = 0.45;
const eenheid = new THREE.Matrix4();

/** Smal kozijn met handgreep en een witte streep op ooghoogte, zodat je het glas ziet. */
function kozijn([b, h]: readonly [number, number]): Vorm {
  return voegSamen([
    doos([b, 0.1, 0.045], [0, -h / 2, 0], DONKERSTAAL),
    doos([b, 0.07, 0.045], [0, h / 2 - 0.07, 0], DONKERSTAAL),
    ...[-1, 1].map((kant) => doos([0.055, h, 0.045], [kant * (b / 2 - 0.028), -h / 2, 0], DONKERSTAAL)),
    ...[-1, 1].map((kant) => doos([0.03, 0.5, 0.09], [kant * (b / 2 - 0.12), -0.4, 0], STAAL)),
    ...[-0.1, 0.28].map((y) => doos([b - 0.12, 0.05, 0.03], [0, y, 0], WIT)),
  ]);
}

/** Stalen beugel om het glas van een klapdeurtje, in een maat van 1 bij 1: hij rekt mee met het deurtje. */
const beugel = (): Vorm => voegSamen([
  ...[0.3, -0.36].map((y) => doos([1.01, 0.045, 0.045], [0, y, 0], STAAL)),
  ...[-1, 1].map((kant) => doos([0.09, 0.7, 0.04], [kant * 0.47, -0.36, 0], STAAL)),
]);

/** Gebogen stalen buis zonder glas, zoals bij de poortjes van de fietsenstalling. Rond aan beide kanten, dus links en rechts gelijk. */
function buisbeugel([b, h]: readonly [number, number]): Vorm {
  const [x, y, r] = [b / 2, h / 2, 0.09];
  const hoek = (kx: 1 | -1, ky: 1 | -1): Drie[] => [0, 45, 90].map((graden) => {
    const a = (graden * Math.PI) / 180;
    return [kx * (x - r + Math.cos(a) * r), ky * (y - r + Math.sin(a) * r), 0];
  });
  const rond = [...hoek(1, 1), ...hoek(-1, 1).reverse(), ...hoek(-1, -1), ...hoek(1, -1).reverse()];
  return voegSamen(rond.map((punt, i) => stang(punt, rond[(i + 1) % rond.length]!, 0.018, STAAL, 5)));
}

/** Stand van een paneel als het voor een deel open is. */
function zetPaneel(paneel: Paneel, stand: number, matrix: THREE.Matrix4, terug: boolean) {
  const { v, y, u, maat: [b, h], graden, soort, kant } = paneel;
  const hoek = Math.PI - THREE.MathUtils.degToRad(graden);
  const open = stand ** 2 * (3 - 2 * stand);
  if (soort === 'schuif') {
    const opzij = kant * (b / 2 + open * (b - 0.08));
    return matrix.makeRotationY(hoek).setPosition(v + Math.cos(hoek) * opzij, y + h / 2, u - Math.sin(hoek) * opzij);
  }
  matrix.makeRotationY(hoek).setPosition(v, y + h / 2, u);
  matrix.multiply(eenheid.makeRotationY((terug ? -1 : 1) * kant * open * 1.45));
  return matrix.multiply(eenheid.makeTranslation((kant * b) / 2, 0, 0));
}

/** Schuifdeuren en klapdeurtjes van poortjes; per soort en laag één tekenopdracht voor het glas. */
export function maakDeuren(plaats: Bouwplaats) {
  const panelen = new Map<string, Paneel[]>();
  /** Plekken waar een ander dan de speler langs wil, met tot wanneer de deur openblijft. */
  const bezoek: Bezoek[] = [];
  /** Wil een ander dan de speler hier nu langs? */
  const bezocht = (v: number, u: number, bereik: number) => bezoek.some((b) => Math.hypot(b.v - v, b.u - u) < bereik);
  const draaiwerk = maakDraaiwerk(plaats, bezocht);
  return {
    voegDraaideur: draaiwerk.voeg,
    zetMensen: draaiwerk.zetMensen,
    voeg(laag: Laag, paneel: Paneel) {
      const sleutel = `${laag} ${paneel.soort}`;
      panelen.set(sleutel, [...(panelen.get(sleutel) ?? []), paneel]);
    },
    /** Opent de deur of het poortje bij deze plek in de wereld, bijvoorbeeld voor een reiziger. */
    open(x: number, z: number) {
      const [v, u] = plaats.stelsel.naarLokaal([x, z]);
      bezoek.push({ v, u, tot: performance.now() + 1600 });
    },
    bezocht,
    bouw() {
      draaiwerk.bouw();
      for (const [sleutel, lijst] of panelen) bouwPanelen(plaats, sleutel.split(' ')[0] as Laag, lijst, bezoek);
    },
  };
}

function bouwPanelen(plaats: Bouwplaats, laag: Laag, panelen: readonly Paneel[], bezoek: Bezoek[]) {
  const { soort, maat } = panelen[0]!;
  const omlijst = soort === 'schuif' || soort === 'draai';
  const { glas, matglas, lak } = plaats.materialen;
  // Kozijn en buis hebben hun echte maat; glas en de beugel eromheen rekken mee met het paneel.
  const vast = soort === 'klap' ? null : new THREE.InstancedMesh(omlijst ? kozijn(maat) : buisbeugel(maat), lak, panelen.length);
  const rekt: THREE.InstancedMesh[] = [];
  if (soort !== 'beugel') {
    const ruit = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.025), omlijst ? glas : matglas, panelen.length);
    ruit.renderOrder = 4;
    rekt.push(ruit);
  }
  if (soort === 'klap') rekt.push(new THREE.InstancedMesh(beugel(), lak, panelen.length));
  const reeksen = vast ? [...rekt, vast] : rekt;
  for (const reeks of reeksen) reeks.frustumCulled = false;
  const standen = new Float32Array(panelen.length);
  const terug = panelen.map(() => false);
  const [matrix, schaal] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const zet = (i: number) => {
    const paneel = panelen[i]!;
    zetPaneel(paneel, standen[i]!, matrix, terug[i]!);
    vast?.setMatrixAt(i, matrix);
    matrix.multiply(schaal.makeScale(...paneel.maat, 1));
    for (const reeks of rekt) reeks.setMatrixAt(i, matrix);
  };
  panelen.forEach((_, i) => zet(i));
  const moetOpen = ({ v, u, y, bereik, open }: Paneel, ik: Plaats) => open ? open() :
    (Math.abs(ik.y - y) < 2 && Math.hypot(ik.x - v, ik.z - u) < bereik)
    || bezoek.some((b) => Math.hypot(b.v - v, b.u - u) < bereik);
  plaats.bewegers.push({
    laag,
    groep: new THREE.Group().add(...reeksen),
    vanBuiten: 150,
    ververs(sec, ik) {
      let anders = false;
      panelen.forEach((paneel, i) => {
        const nieuw = THREE.MathUtils.clamp(standen[i]! + (moetOpen(paneel, ik) ? sec : -sec) / OPEN_S, 0, 1);
        if (nieuw === standen[i]) return;
        // Deuren gaan per twee: één geluid is genoeg.
        if (standen[i] === 0 && paneel.kant === 1) {
          const [x, z] = plaats.stelsel.naarWereld(paneel.v, paneel.u);
          plaats.meld(omlijst ? 'winkeldeur' : 'poortje', { x, y: paneel.y + 1, z });
        }
        if (standen[i] === 0) terug[i] = paneel.terug?.() ?? false;
        standen[i] = nieuw;
        zet(i);
        anders = true;
      });
      if (anders) for (const reeks of reeksen) reeks.instanceMatrix.needsUpdate = true;
      while (bezoek[0] && bezoek[0].tot < performance.now()) bezoek.shift();
    },
  });
}

export type Deurwerk = ReturnType<typeof maakDeuren>;
