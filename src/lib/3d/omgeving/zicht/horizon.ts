import { dakOp, RASTER_M, type Dakraster } from './dakraster';

/** Zoveel richtingen rondom, en zo ver zoeken we naar huizen waar je niet overheen kijkt. */
const [STRALEN, VER_M] = [720, 260];
const BAK_M = 10;
const BAKKEN = VER_M / BAK_M;
/** Verderop kijken we om de vier meter; een huis dat we zo missen, verbergt hooguit iets te weinig. */
const VERDEROP_M = 80;
/** Wat vlak voor je neus staat, telt niet: daar kijkt de camera soms doorheen. */
const BEGIN_M = 8;
/** Zoveel moet een huis er minstens boven uitsteken, per meter afstand. */
const RUIM = 0.01;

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

/**
 * Onthoudt per richting hoe hoog de huizen voor je boven de grond uitkomen, en vanaf welke afstand. Zo weet je zonder te tekenen
 * wat erachter schuilgaat. Bij twijfel is iets niet verborgen.
 */
export function maakHorizon() {
  const helling = new Float32Array(STRALEN * BAKKEN);
  let oogY = 0;
  let dicht = false;
  return {
    begin(y: number) {
      helling.fill(-Infinity);
      [oogY, dicht] = [y, false];
    },
    /** `oog` staat in de meters van dit raster. */
    voegToe(raster: Dakraster, oog: Oog) {
      // Onder een dak kijk je door ramen en deuren naar buiten; dan weten we het niet.
      if (dakOp(raster, oog.x, oog.z) > oog.y) dicht = true;
      for (let i = 0; i < STRALEN; i++) {
        const richting = RICHTING[i]!;
        const [rx, rz] = richting;
        const [van, tot] = doorRaster(raster, oog, richting);
        for (let ver = van; ver < tot; ver += ver < VERDEROP_M ? RASTER_M : RASTER_M * 2) {
          const steil = (dakOp(raster, oog.x + rx * ver, oog.z + rz * ver) - oog.y) / ver;
          const plek = i * BAKKEN + Math.floor(ver / BAK_M);
          if (steil > helling[plek]!) helling[plek] = steil;
        }
      }
    },
    /** Wat dichterbij hoog is, blijft dat ook verderop. */
    klaar() {
      for (let i = 0; i < helling.length; i++) if (i % BAKKEN) helling[i] = Math.max(helling[i]!, helling[i - 1]!);
    },
    /** Gaat een rond ding helemaal schuil? `dx` en `dz` gerekend vanaf je oog, `top` in dezelfde hoogte als `y` bij `begin`. */
    verbergt(dx: number, dz: number, straal: number, top: number): boolean {
      const ver = Math.hypot(dx, dz);
      const bak = Math.min(BAKKEN, Math.floor((ver - straal) / BAK_M)) - 1;
      if (dicht || bak < 0) return false;
      const hoger = top - oogY;
      const nodig = hoger / (hoger > 0 ? ver - straal : ver + straal) + RUIM;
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
