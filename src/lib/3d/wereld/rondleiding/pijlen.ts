import * as THREE from 'three';
import { klem } from '@/lib/rekenen/getal';
import type { Navigatie } from '../typen';
import { plekOp, type Routewijzer } from './routewijzer';

/** Om de zoveel meter een pijl; de eerste iets voor je voeten, en niet verder dan je nog ziet. */
const [TUSSEN_M, EERSTE_M, VERSTE_M, MEESTE] = [4, 2, 46, 12];
/** Net boven de stoep, zodat hij niet door de tegels heen flikkert. */
const HOOG_M = 0.05;
/** Een pijl komt in zoveel meter op, en wordt kleiner als je eroverheen loopt. */
const GROEI_M = 3;
/** Zo hard glijden de pijlen over de vloer vooruit, en eens per zoveel tellen loopt er een lichtgolf overheen. */
const [GLIJ_MS, GOLF_S, GOLF_M] = [1.6, 1.5, 24];
/** Blauw met een witte rand: zo zie je ze op donkere klinkers en op lichte tegels. */
const [BLAUW, RAND, LICHT] = ['#1f6bff', '#ffffff', '#9cc4ff'];

/** Een platte pijlpunt naar het noorden. Lang en smal, want van achter je personage zie je hem bijna van opzij. */
function punt(rand: number): THREE.BufferGeometry {
  const [breed, lang, dik] = [0.5 + rand, 1.5 + rand * 3, 0.62 + rand * 3.6];
  const achter = -lang / 2 - rand * 0.3;
  const vorm = new THREE.Shape([
    [-breed, achter], [0, achter + lang - dik], [breed, achter], [breed, achter + dik], [0, achter + lang], [-breed, achter + dik],
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ShapeGeometry(vorm).rotateX(-Math.PI / 2);
}

const lak = (color: string, laag: number) => new THREE.MeshBasicMaterial({
  color, toneMapped: false, transparent: true, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -laag, polygonOffsetUnits: -laag,
});

/** Een witte pijl met daar vlak boven een smallere, die zijn blauw per pijl krijgt. */
function maakLagen() {
  return [[0.09, 1], [0, 2]].map(([rand, laag]) => {
    const beeld = new THREE.InstancedMesh(punt(rand!), lak(RAND, laag!), MEESTE);
    beeld.renderOrder = laag!;
    beeld.frustumCulled = false;
    beeld.count = 0;
    return beeld;
  });
}

/** Blauwe pijlen op de grond, langs de weg die voor je ligt. */
export function maakPijlen(navigatie: Pick<Navigatie, 'vloerBij'>, rustig: boolean) {
  const beelden = maakLagen();
  const groep = new THREE.Group().add(...beelden);
  groep.name = 'routepijlen';
  const [hulp, helling, kleur] = [new THREE.Object3D(), new THREE.Vector3(), new THREE.Color()];
  const [blauw, licht] = [new THREE.Color(BLAUW), new THREE.Color(LICHT)];
  let tijd = 0;

  /** Zet de hulp op zijn plek op de weg; onwaar als daar geen vloer ligt. */
  function zet(lijn: NonNullable<ReturnType<Routewijzer['nu']>['lijn']>, op: number): boolean {
    const [{ plek }, achter, voor] = [plekOp(lijn, op), plekOp(lijn, op - 0.5).plek, plekOp(lijn, op + 0.5).plek];
    const vloer = navigatie.vloerBij(plek);
    if (!vloer) return false;
    const hoogte = ({ x, z }: typeof plek) => vloer.hoogte(x, z);
    hulp.position.set(plek.x, hoogte(plek) + HOOG_M, plek.z);
    // Op een brug of helling ligt de pijl mee schuin.
    helling.set(voor.x - achter.x, hoogte(voor) - hoogte(achter), voor.z - achter.z);
    if (helling.lengthSq() < 0.01) return false;
    hulp.rotation.set(Math.atan2(helling.y, Math.hypot(helling.x, helling.z)), Math.atan2(-helling.x, -helling.z), 0, 'YXZ');
    return true;
  }

  return {
    groep,
    /** Hoeveel er liggen. */
    aantal: () => beelden[0]!.count,
    /** Zonder weg zijn er geen pijlen. */
    ververs(sec: number, { lijn, op }: Pick<ReturnType<Routewijzer['nu']>, 'lijn' | 'op'>) {
      tijd += sec;
      let aantal = 0;
      const eind = lijn?.meters.at(-1) ?? 0;
      // Ze liggen op de weg, los van jou, en glijden samen vooruit. Bij weinig beweging liggen ze stil.
      const glij = rustig ? 0 : (tijd * GLIJ_MS) % TUSSEN_M;
      const eerste = Math.ceil((op + EERSTE_M - glij) / TUSSEN_M) * TUSSEN_M + glij;
      for (let bij = eerste; lijn && aantal < MEESTE && bij < eind; bij += TUSSEN_M) {
        const vooruit = bij - op;
        if (vooruit > VERSTE_M) break;
        if (!zet(lijn, bij)) continue;
        const golf = rustig ? 0 : Math.max(0, Math.sin((tijd / GOLF_S - vooruit / GOLF_M) * Math.PI * 2));
        const einde = Math.min(VERSTE_M - vooruit, eind - bij);
        hulp.scale.setScalar(klem((vooruit - EERSTE_M) / GROEI_M, 0.05) * klem(einde / GROEI_M, 0.05));
        beelden[1]!.setColorAt(aantal, kleur.copy(blauw).lerp(licht, golf));
        hulp.updateMatrix();
        for (const beeld of beelden) beeld.setMatrixAt(aantal, hulp.matrix);
        aantal++;
      }
      for (const beeld of beelden) {
        beeld.count = aantal;
        beeld.instanceMatrix.needsUpdate = true;
        if (beeld.instanceColor) beeld.instanceColor.needsUpdate = true;
      }
    },
    opruimen() {
      groep.removeFromParent();
      for (const beeld of beelden) {
        beeld.geometry.dispose();
        beeld.material.dispose();
        beeld.dispose();
      }
    },
  };
}
