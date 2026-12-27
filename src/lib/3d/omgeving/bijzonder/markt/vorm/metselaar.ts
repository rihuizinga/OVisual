import * as THREE from 'three';
import { LAAGCODE, LAGEN, legLagen, type Laag } from './lagen';
import type { Plek3, Punt2, Verf } from './typen';

/** Stapjes per meter voor de plek op een vlak; de shader deelt hier weer door. */
export const PER_M = 64;

/** Rijen getallen die vanzelf groeien, meteen in de kleinste maat: 24 bytes per hoekpunt. */
function maakRijen() {
  let ruimte = 2048;
  let aantal = 0;
  const maak = (hoeken: number) => ({
    plek: new Float32Array(hoeken * 3),
    normaal: new Int8Array(hoeken * 4),
    verf: new Uint8Array(hoeken * 4),
    vlak: new Int16Array(hoeken * 2),
  });
  let rijen = maak(ruimte);
  function groei() {
    const oud = rijen;
    ruimte *= 2;
    rijen = maak(ruimte);
    for (const naam of Object.keys(oud) as (keyof typeof oud)[]) rijen[naam].set(oud[naam]);
  }
  return {
    hoek(x: number, y: number, z: number, [nx, ny, nz]: Plek3, { kleur, stof }: Verf, u: number, v: number, code: number): number {
      if (aantal === ruimte) groei();
      const { plek, normaal, verf, vlak } = rijen;
      plek.set([x, y, z], aantal * 3);
      normaal.set([Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127)], aantal * 4);
      verf.set([kleur[0], kleur[1], kleur[2], stof + code], aantal * 4);
      vlak.set([Math.round(u * PER_M), Math.round(v * PER_M)], aantal * 2);
      return aantal++;
    },
    klaar(lagen: Readonly<Record<Laag, readonly number[]>>): THREE.BufferGeometry {
      const index = LAGEN.flatMap((laag) => lagen[laag]);
      const { plek, normaal, verf, vlak } = rijen;
      const vorm = new THREE.BufferGeometry();
      vorm.setAttribute('position', new THREE.BufferAttribute(plek.slice(0, aantal * 3), 3));
      vorm.setAttribute('normal', new THREE.BufferAttribute(normaal.slice(0, aantal * 4), 4, true));
      vorm.setAttribute('verf', new THREE.BufferAttribute(verf.slice(0, aantal * 4), 4, true));
      vorm.setAttribute('vlak', new THREE.BufferAttribute(vlak.slice(0, aantal * 2), 2));
      vorm.setIndex(new THREE.BufferAttribute(aantal < 65_536 ? new Uint16Array(index) : new Uint32Array(index), 1));
      vorm.computeBoundingSphere();
      legLagen(vorm, { ver: lagen.ver.length, groot: lagen.groot.length, klein: lagen.klein.length, midden: lagen.midden.length });
      return vorm;
    },
  };
}

/** Draait een richting mee met de matrix en maakt hem weer één lang. */
function draai([x, y, z]: Plek3, { elements: e }: THREE.Matrix4): Plek3 {
  const [a, b, c] = [e[0]! * x + e[4]! * y + e[8]! * z, e[1]! * x + e[5]! * y + e[9]! * z, e[2]! * x + e[6]! * y + e[10]! * z];
  const lang = Math.hypot(a, b, c) || 1;
  return [a / lang, b / lang, c / lang];
}

type Driehoeken = readonly (readonly number[])[];

/** Som over alle driehoeken: klopt ook als de eerste drie hoeken op één lijn liggen. */
function normaalVan(hoeken: readonly Plek3[], driehoeken: Driehoeken): Plek3 {
  let [nx, ny, nz] = [0, 0, 0];
  for (const [i, j, k] of driehoeken) {
    const [a, b, c] = [hoeken[i!]!, hoeken[j!]!, hoeken[k!]!];
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    nx += uy * vz - uz * vy;
    ny += uz * vx - ux * vz;
    nz += ux * vy - uy * vx;
  }
  const lang = Math.hypot(nx, ny, nz) || 1;
  return [nx / lang, ny / lang, nz / lang];
}

interface Beeldvorm {
  plek: ArrayLike<number>;
  normaal: ArrayLike<number>;
  index: Iterable<number>;
}

const WAAIERS = Array.from({ length: 40 }, (_, hoeken) => Array.from({ length: Math.max(0, hoeken - 2) }, (_, i) => [0, i + 1, i + 2]));

type Hoek = (punt: Plek3, normaal: Plek3, verf: Verf, u: number, v: number) => number;

/** Zet de hoeken van een rond ding neer en geeft de nummers van zijn driehoeken. */
function draaiRond(hoek: Hoek, stand: THREE.Matrix4, profiel: readonly Punt2[], zijden: number, verf: Verf): number[] {
  const index: number[] = [];
  const ringen = profiel.map(([straal, y], i) => {
    const [vorige, volgende] = [profiel[Math.max(0, i - 1)]!, profiel[Math.min(profiel.length - 1, i + 1)]!];
    const [uit, op] = [volgende[1] - vorige[1], vorige[0] - volgende[0]];
    return Array.from({ length: zijden + 1 }, (_, k) => {
      const h = (k / zijden) * 2 * Math.PI;
      const [s, c] = [Math.sin(h), Math.cos(h)];
      return hoek([s * straal, y, c * straal], draai([s * uit, op, c * uit], stand), verf, h * straal, y);
    });
  });
  for (let i = 1; i < ringen.length; i++) {
    for (let k = 0; k < zijden; k++) {
      const [a, b, c, d] = [ringen[i - 1]![k]!, ringen[i - 1]![k + 1]!, ringen[i]![k + 1]!, ringen[i]![k]!];
      index.push(a, b, c, a, c, d);
    }
  }
  return index;
}

const legeLagen = (): Record<Laag, number[]> => ({ ver: [], groot: [], klein: [], midden: [] });

/** Verzamelt vlakken tot één vorm. Alles in meters: x naar rechts, y omhoog en z naar je toe, gezien van het plein. */
export function maakMetselaar() {
  const rijen = maakRijen();
  const lagen = legeLagen();
  let index = lagen.groot;
  let code = LAAGCODE.groot;
  let stand = new THREE.Matrix4();

  function hoek([x, y, z]: Plek3, normaal: Plek3, verf: Verf, u: number, v: number) {
    const e = stand.elements;
    return rijen.hoek(
      e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, e[1]! * x + e[5]! * y + e[9]! * z + e[13]!, e[2]! * x + e[6]! * y + e[10]! * z + e[14]!,
      normaal, verf, u, v, code,
    );
  }

  return {
    /** Alles wat `bouw` maakt, staat op de plek en in de draai van deze matrix. */
    in(matrix: THREE.Matrix4, bouw: () => void) {
      const vorige = stand;
      stand = vorige.clone().multiply(matrix);
      bouw();
      stand = vorige;
    },
    /** Alles wat `bouw` maakt, hoort bij deze laag. */
    laag(naam: Laag, bouw: () => void) {
      const vorige = [index, code] as const;
      [index, code] = [lagen[naam], LAAGCODE[naam]];
      bouw();
      [index, code] = vorige;
    },
    /** Plat vlak met de hoeken tegen de klok in, gezien van buiten. `driehoeken` is nodig als het niet bol is. */
    vlak(hoeken: readonly Plek3[], verf: Verf, driehoeken: Driehoeken = WAAIERS[hoeken.length]!, nul: Plek3 = [0, 0, 0]) {
      const n = normaalVan(hoeken, driehoeken);
      // Rechts en omhoog langs het vlak, zodat stenen altijd waterpas liggen.
      const plat = Math.hypot(n[0], n[2]);
      const [rx, rz] = plat < 0.04 ? [1, 0] : [n[2] / plat, -n[0] / plat];
      const [ox, oy, oz] = [n[1] * rz, n[2] * rx - n[0] * rz, -n[1] * rx];
      const buiten = draai(n, stand);
      const nummers = hoeken.map((punt) => {
        const [x, y, z] = [punt[0] - nul[0], punt[1] - nul[1], punt[2] - nul[2]];
        return hoek(punt, buiten, verf, x * rx + z * rz, x * ox + y * oy + z * oz);
      });
      for (const [a, b, c] of driehoeken) index.push(nummers[a!]!, nummers[b!]!, nummers[c!]!);
    },
    /** Rond ding om een staande as, met zacht verlopend licht. `profiel` loopt van onder naar boven als [straal, hoogte]. */
    rond: (profiel: readonly Punt2[], zijden: number, verf: Verf) => index.push(...draaiRond(hoek, stand, profiel, zijden, verf)),
    /** Neemt een kant-en-klare vorm over, met drie getallen per hoek, op de plek en in de maat van dit moment. */
    neem({ plek, normaal, index: hoeken }: Beeldvorm, verf: (hoek: number) => Verf) {
      const nummers = Array.from({ length: plek.length / 3 }, (_, i) => {
        const [x, y, z] = [plek[i * 3]!, plek[i * 3 + 1]!, plek[i * 3 + 2]!];
        return hoek([x, y, z], draai([normaal[i * 3]!, normaal[i * 3 + 1]!, normaal[i * 3 + 2]!], stand), verf(i), x, y);
      });
      for (const nr of hoeken) index.push(nummers[nr]!);
    },
    /** Zoveel driehoeken zie je van dichtbij. */
    driehoeken: () => (lagen.groot.length + lagen.klein.length + lagen.midden.length) / 3,
    klaar: () => rijen.klaar(lagen),
  };
}
export type Metselaar = ReturnType<typeof maakMetselaar>;
