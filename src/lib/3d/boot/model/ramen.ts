import * as THREE from 'three';
import { stang, verf, type Drie, type Verf, type Vorm } from '../../station/basis/vormen';

/** Een raam met zijn lijst; ruiten en lijsten hebben elk hun eigen materiaal. */
export interface Raam {
  lijst: Vorm;
  ruit: Vorm;
}
interface Lijst {
  /** Breedte van de lijst. */
  rand: number;
  /** Straal van de hoeken van de ruit. */
  rond: number;
  dik?: number;
}

const GLAS: Verf = { kleur: '#ffffff' };
const HOEKSTAPPEN = 3;

const op = (lijst: readonly THREE.Vector2[], i: number) => lijst[(i + lijst.length) % lijst.length]!;

/** Schuift elke zijde van een bolle veelhoek (linksom) naar binnen. */
function krimp(hoeken: readonly THREE.Vector2[], rand: number): THREE.Vector2[] {
  const zijden = hoeken.map((a, i) => {
    const richting = op(hoeken, i + 1).clone().sub(a).normalize();
    return { richting, plek: a.clone().add(new THREE.Vector2(-richting.y, richting.x).multiplyScalar(rand)) };
  });
  return zijden.map(({ richting, plek }, i) => {
    const vorige = zijden[(i + zijden.length - 1) % zijden.length]!;
    const ver = plek.clone().sub(vorige.plek).cross(richting) / vorige.richting.cross(richting);
    return vorige.plek.clone().addScaledVector(vorige.richting, ver);
  });
}

/** Maakt de hoeken rond. */
function rondAf(hoeken: readonly THREE.Vector2[], straal: number): THREE.Vector2[] {
  return hoeken.flatMap((hoek, i) => {
    const naar = (ander: THREE.Vector2) => {
      const lijn = ander.clone().sub(hoek);
      return hoek.clone().addScaledVector(lijn, Math.min(0.45, straal / lijn.length()));
    };
    return new THREE.QuadraticBezierCurve(naar(op(hoeken, i - 1)), hoek, naar(op(hoeken, i + 1))).getPoints(HOEKSTAPPEN);
  });
}

/** Het vlak dat het best door de hoeken gaat: daarin tekenen we plat, en daarna zetten we het op zijn plek. */
function vlakDoor(hoeken: readonly THREE.Vector3[]) {
  const midden = hoeken.reduce((som, hoek) => som.add(hoek), new THREE.Vector3()).divideScalar(hoeken.length);
  const loodrecht = new THREE.Vector3();
  hoeken.forEach((hoek, i) => {
    const volgende = hoeken[(i + 1) % hoeken.length]!;
    loodrecht.add(hoek.clone().sub(midden).cross(volgende.clone().sub(midden)));
  });
  loodrecht.normalize();
  const opzij = hoeken[1]!.clone().sub(hoeken[0]!).projectOnPlane(loodrecht).normalize();
  return new THREE.Matrix4().makeBasis(opzij, loodrecht.clone().cross(opzij), loodrecht).setPosition(midden);
}

/** Een ruit met ronde hoeken in een platte lijst, tussen de hoeken van een bol vlak. */
export function maakRaam(hoeken: readonly Drie[], { rand, rond, dik = 0.035 }: Lijst, stijl: Verf): Raam {
  const punten = hoeken.map((hoek) => new THREE.Vector3(...hoek));
  const stand = vlakDoor(punten);
  const terug = stand.clone().invert();
  const plat = punten.map((punt) => punt.clone().applyMatrix4(terug)).map(({ x, y }) => new THREE.Vector2(x, y));
  const opening = rondAf(krimp(plat, rand), rond);
  const vlak = new THREE.Shape(plat);
  vlak.holes.push(new THREE.Path(opening));
  const lijst = new THREE.ExtrudeGeometry(vlak, { depth: dik, bevelEnabled: false }).translate(0, 0, -dik / 2);
  return {
    lijst: verf(lijst.applyMatrix4(stand), stijl),
    ruit: verf(new THREE.ShapeGeometry(new THREE.Shape(opening)).applyMatrix4(stand), GLAS),
  };
}

/** Stijlen langs een lijn van punten; ze dekken ook de naden tussen twee ramen af. */
export const stijlen = (punten: readonly Drie[], straal: number, stijl: Verf): Vorm[] =>
  punten.slice(1).map((punt, i) => stang(punten[i]!, punt, straal, stijl, 6));

export const spiegel = (punten: readonly Drie[]): Drie[] => punten.map(([x, y, z]): Drie => [-x, y, z]);
