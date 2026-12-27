import { dakOp, RASTER_M, SPELING_M, type Dakraster } from './dakraster';

/** Zoveel richtingen rondom, en zo ver zoeken we naar huizen waar je niet overheen kijkt. */
export const STRALEN = 720;
const VER_M = 260;
/** Zoveel mag je oog op en neer gaan voordat het antwoord niet meer telt. */
export const OMHOOG_M = 0.2;
const BAK_M = 10;
const BAKKEN = VER_M / BAK_M;
/** Verderop kijken we om de vier meter; een huis dat we zo missen, verbergt hooguit iets te weinig. */
const VERDEROP_M = 80;
/** Wat vlak voor je neus staat, telt niet: daar kijkt de camera soms doorheen. */
const BEGIN_M = 8;
/** Zoveel moet een huis er minstens boven uitsteken, per meter afstand. */
const RUIM = 0.005;

const RICHTING = Array.from({ length: STRALEN }, (_, i) => {
  const hoek = (i / STRALEN) * Math.PI * 2;
  return [Math.cos(hoek), Math.sin(hoek)] as const;
});

interface Oog {
  x: number;
  y: number;
  z: number;
}

/** Waar een straal een raster in en uit gaat, in meters; leeg als hij het mist. */
function doorRaster({ x, z, breed, diep }: Dakraster, oog: Oog, [rx, rz]: readonly [number, number]): [number, number] {
  let [van, tot] = [BEGIN_M, VER_M];
  for (const [begin, maat, plek, richting] of [[x, breed, oog.x, rx], [z, diep, oog.z, rz]] as const) {
    const einde = begin + (maat - 1) * RASTER_M;
    if (Math.abs(richting) < 1e-9) {
      if (plek < begin || plek > einde) return [1, 0];
      continue;
    }
    const [p, q] = [(begin - plek) / richting, (einde - plek) / richting];
    [van, tot] = [Math.max(van, Math.min(p, q)), Math.min(tot, Math.max(p, q))];
  }
  return [van, tot];
}

/** Een tegel met daken, met je oog in de meters van die tegel. */
export interface Kijkraster {
  raster: Dakraster;
  oog: Oog;
}

/**
 * Onthoudt per richting hoe hoog de huizen voor je boven de grond uitkomen, en vanaf welke afstand. Zo weet je zonder te tekenen
 * wat erachter schuilgaat. Het antwoord blijft waar als je oog tot `SPELING_M` opzij en `OMHOOG_M` op en neer gaat. Bij twijfel is
 * iets niet verborgen.
 */
export function maakHorizon(oogY: number, tegels: readonly Kijkraster[]) {
  const helling = new Float32Array(STRALEN * BAKKEN).fill(-Infinity);

  /** Eén richting. Is een huis dichtbij al zo steil dat geen dak erbovenuit kan komen, dan hoeven we niet verder te kijken. */
  function kijk(nummer: number) {
    const [rx, rz] = RICHTING[nummer]!;
    const rij = nummer * BAKKEN;
    let [steilst, bij] = [-Infinity, 0];
    for (const { raster, oog } of tegels) {
      const [van, tot] = doorRaster(raster, oog, RICHTING[nummer]!);
      for (let ver = van; ver < tot; ver += ver < VERDEROP_M ? RASTER_M : RASTER_M * 2) {
        if (steilst > 0 && ver > bij && (raster.hoogst - oog.y) / ver < steilst) break;
        const hoger = dakOp(raster, oog.x + rx * ver, oog.z + rz * ver) - oog.y - OMHOOG_M;
        const steil = hoger / (hoger > 0 ? ver + SPELING_M : ver - SPELING_M);
        const plek = rij + Math.floor(ver / BAK_M);
        if (steil > helling[plek]!) helling[plek] = steil;
        if (steil > steilst) [steilst, bij] = [steil, ver];
      }
    }
    // Wat dichterbij hoog is, blijft dat ook verderop.
    for (let i = rij + 1; i < rij + BAKKEN; i++) helling[i] = Math.max(helling[i]!, helling[i - 1]!);
  }
  return {
    kijk,
    /** Onder een dak kijk je door ramen en deuren naar buiten; dan weten we het niet. */
    onderDak: tegels.some(({ raster, oog }) => dakOp(raster, oog.x, oog.z) > oog.y),
    /** Gaat een rond ding helemaal schuil? `dx` en `dz` gerekend vanaf het oog, `top` in dezelfde hoogte als `oogY`. */
    verbergt(dx: number, dz: number, straal: number, top: number): boolean {
      const ver = Math.hypot(dx, dz);
      const vlakbij = ver - straal - SPELING_M;
      const bak = Math.min(BAKKEN, Math.floor(vlakbij / BAK_M)) - 1;
      if (bak < 0) return false;
      const hoger = top - oogY + OMHOOG_M;
      const nodig = hoger / (hoger > 0 ? vlakbij : ver + straal + SPELING_M) + RUIM;
      const naarStraal = STRALEN / (Math.PI * 2);
      const [midden, half] = [Math.atan2(dz, dx) * naarStraal, Math.asin(straal / ver) * naarStraal];
      for (let i = Math.floor(midden - half) - 1; i <= Math.ceil(midden + half) + 1; i++) {
        if (helling[(((i % STRALEN) + STRALEN) % STRALEN) * BAKKEN + bak]! < nodig) return false;
      }
      return true;
    },
  };
}
export type Horizon = ReturnType<typeof maakHorizon>;
