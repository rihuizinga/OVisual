import * as THREE from 'three';
import type { Werk } from '../../navigatie/werk';
import type { Vorm } from '../../station/basis/vormen';
import type { Plaats } from '../../wereld/typen';
import { maakAutostof } from '../model/autostof';
import type { Fijnheid } from '../model/bak';
import { vormAuto, vormWiel, WIEL_M } from '../model/bouwAuto';
import { vormLaadpaal } from '../model/laadpaal';
import { MATEN } from '../model/maten';
import { wielplekken } from '../model/onderdelen';
import type { Autosoort, Geparkeerd } from '../typen';
import { maakKentekens } from './kenteken';

/** Verder weg zie je een auto niet meer, of hij is maar een paar punten groot. */
const ZICHT_M = 150;
/** Zoveel auto's krijgen de fijne en de gewone vorm: de dichtstbijzijnde. De rest is eenvoudig, zodat het totaal klein blijft. */
const [FIJN, GEWOON] = [3, 12];
const [FIJN_TOT_M, GEWOON_TOT_M] = [14, 45];
/** Zoveel auto's staan er hooguit in beeld klaar. */
const HOOGSTENS = 90;
/** Auto's, hun wielen van dichtbij, en laadpalen. */
const STUKS = HOOGSTENS + GEWOON * 5;
/** Pas als je zo ver verder bent, kiezen we opnieuw. */
const MERKBAAR_M = 1.5;
/** Een eigen kenteken per auto lees je alleen van dichtbij. */
const [PLATEN_TOT_M, METPLAAT] = [22, 12];
/** Verder weg krijgt een auto geen schaduw. */
const SCHADUW_M = 40;

const [draai, een, waar, kleur] = [new THREE.Quaternion(), new THREE.Vector3(1, 1, 1), new THREE.Vector3(), new THREE.Color()];
const tint = new THREE.Vector4();
const stand = new THREE.Euler(0, 0, 0, 'YXZ');

/** Waar en hoe een auto staat. */
export const standVan = ({ x, y, z, hoek, helling }: Geparkeerd, naar: THREE.Matrix4): THREE.Matrix4 =>
  naar.compose(waar.set(x, y, z), draai.setFromEuler(stand.set(helling, -hoek, 0)), een);

const SOORTEN = Object.keys(MATEN) as Autosoort[];

function maakReeks(vormen: readonly Vorm[], donker: { value: number }) {
  const som = (tel: (vorm: Vorm) => number) => vormen.reduce((totaal, vorm) => totaal + tel(vorm), 0);
  const reeks = new THREE.BatchedMesh(
    STUKS, som((vorm) => vorm.getAttribute('position').count), som((vorm) => vorm.index!.count), maakAutostof(donker),
  );
  reeks.sortObjects = false;
  // three.js onthoudt één keer waar alle auto's samen staan. Ze verhuizen met je mee, dus dat klopt daarna niet meer.
  reeks.frustumCulled = false;
  reeks.castShadow = reeks.receiveShadow = true;
  return reeks;
}

/** Welke auto's er te zien zijn en hoe fijn, de dichtstbijzijnde eerst. */
export function kiesFijn(autos: readonly Geparkeerd[], oog: Plaats): { auto: Geparkeerd; ver: number; fijn: Fijnheid }[] {
  return autos.filter(({ x, z }) => Math.abs(x - oog.x) < ZICHT_M && Math.abs(z - oog.z) < ZICHT_M)
    .map((auto) => ({ auto, ver: Math.hypot(auto.x - oog.x, auto.y - oog.y, auto.z - oog.z) }))
    .filter(({ ver }) => ver < ZICHT_M).sort((a, b) => a.ver - b.ver).slice(0, HOOGSTENS)
    .map((een, i) => ({ ...een, fijn: i < FIJN && een.ver < FIJN_TOT_M ? 2 : i < GEWOON && een.ver < GEWOON_TOT_M ? 1 : 0 }));
}

/** Tekent alle auto's in twee opdrachten: een voor de auto's en een voor hun kentekens. In hapjes, want de vormen kosten tijd. */
export function* werkAutobeeld(): Werk<Autobeeld> {
  const vormen: Vorm[] = [];
  for (const soort of SOORTEN) {
    for (const fijn of [0, 1, 2] as const) {
      vormen.push(vormAuto(soort, fijn));
      yield;
    }
  }
  vormen.push(vormWiel(1), vormWiel(2), vormLaadpaal());
  const donker = { value: 0 };
  const reeks = maakReeks(vormen, donker);
  const ids = vormen.map((vorm) => {
    const id = reeks.addGeometry(vorm);
    vorm.dispose();
    return id;
  });
  yield;
  return maakBeeld(reeks, ids, donker);
}

/** Eén getal voor de stof: lampen aan (1), remt (2) en achteruit (4), en daarboven de deuken voor (8) en achter (32). */
const lampenVan = ({ rit }: Geparkeerd) =>
  Number(rit?.licht ?? false) + 2 * Number(rit?.remt ?? false) + 4 * Number(rit?.achteruit ?? false);
const deukenVan = ({ schade }: Geparkeerd) => (schade ? 8 * schade.voor + 32 * schade.achter : 0);

const [wiel, rek] = [new THREE.Matrix4(), new THREE.Vector3()];
/** Waar elk wiel van een auto zit: de voorwielen sturen mee, en alles draait zo ver als de auto gereden heeft. */
function* wielenVan({ soort, rit = { stuur: 0, gereden: 0 } }: Geparkeerd, auto: THREE.Matrix4): Generator<THREE.Matrix4> {
  const maat = MATEN[soort];
  const [groot, rol] = [maat.wiel / WIEL_M, -rit.gereden / maat.wiel];
  for (const [i, { kant, plek: [x, y, z] }] of wielplekken(maat).entries()) {
    const om = (i < 2 ? -rit.stuur : 0) + (kant === 1 ? 0 : Math.PI);
    draai.setFromEuler(stand.set(rol * kant, om, 0));
    yield wiel.compose(waar.set(x, y, z - maat.lang / 2), draai, rek.set(1, groot, groot)).premultiply(auto);
  }
}

function maakBeeld(reeks: THREE.BatchedMesh, ids: readonly number[], donker: { value: number }) {
  const [[wielGewoon, wielFijn, paal], plek] = [ids.slice(-3) as [number, number, number], new THREE.Matrix4()];
  const leden = Array.from({ length: STUKS }, () => reeks.addInstance(paal));
  for (const id of leden) reeks.setVisibleAt(id, false);
  const kentekens = maakKentekens(METPLAAT, standVan);
  let vorige: Plaats | null = null;
  let ver: number[] = [];
  reeks.onBeforeShadow = ((gewoon) => (...alles: Parameters<typeof gewoon>) => {
    for (const id of ver) reeks.setVisibleAt(id, false);
    gewoon.apply(reeks, alles);
    for (const id of ver) reeks.setVisibleAt(id, true);
  })(reeks.onBeforeShadow);

  function kies(autos: readonly Geparkeerd[], oog: Plaats) {
    const gekozen = kiesFijn(autos, oog);
    let n = 0;
    ver = [];
    const zet = (vorm: number, auto: Geparkeerd, verWeg: boolean, wielstand?: THREE.Matrix4) => {
      const [isWiel, waarheen] = [wielstand !== undefined, wielstand ?? standVan(auto, plek)];
      const id = leden[n++]!;
      reeks.setGeometryIdAt(id, vorm);
      reeks.setMatrixAt(id, waarheen);
      const { r, g, b } = kleur.set(auto.kleur);
      reeks.setColorAt(id, tint.set(r, g, b, lampenVan(auto) + (isWiel ? 0 : deukenVan(auto))));
      reeks.setVisibleAt(id, true);
      if (verWeg) ver.push(id);
    };
    for (const { auto, ver: afstand, fijn } of gekozen) {
      zet(ids[SOORTEN.indexOf(auto.soort) * 3 + fijn]!, auto, afstand > SCHADUW_M);
      if (fijn > 0) for (const wiel of wielenVan(auto, plek)) zet(fijn === 2 ? wielFijn : wielGewoon, auto, false, wiel);
      if (auto.laadt && afstand < GEWOON_TOT_M) zet(paal, auto, afstand > SCHADUW_M);
    }
    for (const id of leden.slice(n)) reeks.setVisibleAt(id, false);
    kentekens.toon(gekozen.filter(({ ver: afstand }) => afstand < PLATEN_TOT_M).map(({ auto }) => auto));
  }

  return {
    groep: new THREE.Group().add(reeks, kentekens.beeld),
    /** Van 0 overdag tot 1 in het donker. */
    zetLampen: (sterkte: number) => void (donker.value = sterkte),
    /** Elk beeld, met de plek van de camera; kost niets zolang die op zijn plek blijft. `opnieuw` na een andere lijst. */
    ververs(autos: readonly Geparkeerd[], oog: Plaats, opnieuw = false) {
      if (!opnieuw && vorige && Math.hypot(oog.x - vorige.x, oog.y - vorige.y, oog.z - vorige.z) < MERKBAAR_M) return;
      vorige = { x: oog.x, y: oog.y, z: oog.z };
      kies(autos, oog);
    },
    opruimen() {
      (reeks.material as THREE.Material).dispose();
      reeks.dispose();
      kentekens.opruimen();
    },
  };
}
export type Autobeeld = ReturnType<typeof maakBeeld>;
