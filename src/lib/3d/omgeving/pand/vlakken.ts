/** Meetkunde van één gebouw: welke driehoeken samen een muur of dakvlak zijn, en waar de randen liggen. */

export const SOORT = { weg: 0, muur: 1, dak: 2 } as const;
/** Wat er langs de rand van een vlak zit. */
export const RAND = { geen: 0, goot: 1, windveer: 2, nok: 3, kiel: 4, voet: 5 } as const;

const DAK_VANAF = 0.3;
const RAND_VER = 60;
/** Veelvoud waarmee de soort rand in hetzelfde getal zit als de afstand. */
export const RANDSTAP = 64;

export interface Muurvlak {
  nx: number;
  nz: number;
  afstand: number;
  van: number;
  tot: number;
  onder: number;
  boven: number;
  /** Hoogte tot waar de muur over de volle breedte loopt. */
  goot: number;
}

export interface Pandvorm {
  driehoeken: number[];
  soort: Uint8Array;
  normaal: Float32Array;
  oppervlak: Float32Array;
  /** Per driehoek het muurvlak waar hij bij hoort. */
  muur: Int32Array;
  muren: Muurvlak[];
  rand: Float32Array;
  grond: number;
  top: number;
  goot: number;
  grondvlak: number;
  schuin: number;
  x: number;
  z: number;
}

type Plekken = Float32Array;

function meetDriehoeken(plek: Plekken, index: Uint32Array, driehoeken: number[]) {
  const n = driehoeken.length;
  const [soort, normaal, oppervlak] = [new Uint8Array(n), new Float32Array(n * 3), new Float32Array(n)];
  let [grond, top] = [Infinity, -Infinity];
  for (const d of driehoeken) {
    for (let k = 0; k < 3; k++) {
      const y = plek[index[d + k]! * 3 + 1]!;
      if (y < grond) grond = y;
      if (y > top) top = y;
    }
  }
  driehoeken.forEach((d, i) => {
    const [a, b, c] = [index[d]! * 3, index[d + 1]! * 3, index[d + 2]! * 3];
    const [ux, uy, uz] = [plek[b]! - plek[a]!, plek[b + 1]! - plek[a + 1]!, plek[b + 2]! - plek[a + 2]!];
    const [vx, vy, vz] = [plek[c]! - plek[a]!, plek[c + 1]! - plek[a + 1]!, plek[c + 2]! - plek[a + 2]!];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const lengte = Math.hypot(nx, ny, nz);
    if (lengte < 1e-5) return;
    oppervlak[i] = lengte / 2;
    normaal.set([nx / lengte, ny / lengte, nz / lengte], i * 3);
    const omhoog = ny / lengte;
    // De bodem ligt op straat en is nooit te zien.
    if (omhoog < -DAK_VANAF && plek[a + 1]! < grond + 0.6) return;
    soort[i] = Math.abs(omhoog) > DAK_VANAF ? SOORT.dak : SOORT.muur;
  });
  return { soort, normaal, oppervlak, grond, top };
}

/** Voegt muurdelen in hetzelfde vlak samen, zodat ramen over de hele gevel op één lijn staan. */
function voegMuren(plek: Plekken, index: Uint32Array, driehoeken: number[], soort: Uint8Array, normaal: Float32Array, grond: number) {
  const muren: Muurvlak[] = [];
  const muur = new Int32Array(driehoeken.length).fill(-1);
  driehoeken.forEach((d, i) => {
    if (soort[i] !== SOORT.muur) return;
    const lengte = Math.hypot(normaal[i * 3]!, normaal[i * 3 + 2]!) || 1;
    const [nx, nz] = [normaal[i * 3]! / lengte, normaal[i * 3 + 2]! / lengte];
    const p = index[d]! * 3;
    const afstand = plek[p]! * nx + plek[p + 2]! * nz;
    let nummer = muren.findIndex((m) => m.nx * nx + m.nz * nz > 0.992 && Math.abs(m.afstand - afstand) < 0.3);
    if (nummer < 0) {
      nummer = muren.push({ nx, nz, afstand, van: Infinity, tot: -Infinity, onder: Infinity, boven: 0, goot: Infinity }) - 1;
    }
    const m = muren[nummer]!;
    muur[i] = nummer;
    for (let k = 0; k < 3; k++) {
      const q = index[d + k]! * 3;
      const [langs, y] = [plek[q]! * m.nz - plek[q + 2]! * m.nx, plek[q + 1]! - grond];
      m.van = Math.min(m.van, langs);
      m.tot = Math.max(m.tot, langs);
      m.onder = Math.min(m.onder, y);
      m.boven = Math.max(m.boven, y);
    }
  });
  return { muren, muur };
}

/** De goot ligt op de laagste bovenhoek van een muur die op de grond begint. */
function zoekGoten(plek: Plekken, index: Uint32Array, driehoeken: number[], muur: Int32Array, muren: Muurvlak[], grond: number) {
  driehoeken.forEach((d, i) => {
    const m = muren[muur[i]!];
    if (!m) return;
    for (let k = 0; k < 3; k++) {
      const y = plek[index[d + k]! * 3 + 1]! - grond;
      if (y > m.onder + 0.6 && y < m.goot) m.goot = y;
    }
  });
  for (const m of muren) if (!Number.isFinite(m.goot)) m.goot = m.boven;
}

function soortRand(eigen: number, ander: number | undefined, i: number, vorm: { soort: Uint8Array; normaal: Float32Array },
  hoogteverschil: number, overHoger: boolean, bol: boolean): number {
  if (ander === undefined) return RAND.geen;
  const { soort, normaal } = vorm;
  if (soort[ander] === SOORT.weg) return RAND.geen;
  if (soort[ander] !== eigen) {
    if (overHoger) return RAND.voet;
    return hoogteverschil < 0.12 ? RAND.goot : RAND.windveer;
  }
  if (eigen === SOORT.muur) return RAND.geen;
  const gelijk = [0, 1, 2].reduce((som, k) => som + normaal[i * 3 + k]! * normaal[ander * 3 + k]!, 0);
  if (gelijk > 0.985) return RAND.geen;
  return bol ? RAND.nok : RAND.kiel;
}

/** Geeft elke hoek de afstand tot de drie zijden, met de soort rand erbij opgeteld. */
function meetRanden(plek: Plekken, index: Uint32Array, driehoeken: number[], vorm: ReturnType<typeof meetDriehoeken>): Float32Array {
  const rand = new Float32Array(driehoeken.length * 9);
  const nummers = new Map<string, number>();
  const nummer = (p: number) => {
    const sleutel = `${Math.round(plek[p]! * 50)},${Math.round(plek[p + 1]! * 50)},${Math.round(plek[p + 2]! * 50)}`;
    let n = nummers.get(sleutel);
    if (n === undefined) nummers.set(sleutel, (n = nummers.size));
    return n;
  };
  const hoeken = driehoeken.map((d) => [0, 1, 2].map((k) => nummer(index[d + k]! * 3)));
  const zijden = new Map<number, number[]>();
  const zijde = (i: number, k: number) => {
    const [a, b] = [hoeken[i]![(k + 1) % 3]!, hoeken[i]![(k + 2) % 3]!];
    return Math.min(a, b) * 1048576 + Math.max(a, b);
  };
  driehoeken.forEach((_, i) => {
    if (vorm.soort[i] === SOORT.weg) return;
    for (let k = 0; k < 3; k++) {
      const sleutel = zijde(i, k);
      const lijst = zijden.get(sleutel);
      if (lijst) lijst.push(i);
      else zijden.set(sleutel, [i]);
    }
  });
  driehoeken.forEach((d, i) => {
    const eigen = vorm.soort[i]!;
    if (eigen === SOORT.weg) return;
    for (let k = 0; k < 3; k++) {
      const ander = zijden.get(zijde(i, k))!.find((j) => j !== i);
      const [p, q, r] = [index[d + ((k + 1) % 3)]! * 3, index[d + ((k + 2) % 3)]! * 3, index[d + k]! * 3];
      const [dx, dy, dz] = [plek[q]! - plek[p]!, plek[q + 1]! - plek[p + 1]!, plek[q + 2]! - plek[p + 2]!];
      const lengte = Math.hypot(dx, dy, dz) || 1;
      const hoogte = (vorm.oppervlak[i]! * 2) / lengte;
      const overkant = ander === undefined ? -1 : driehoeken[ander]! + hoeken[ander]!.findIndex((h) => !hoeken[i]!.includes(h));
      const punt = overkant < 0 ? r : index[overkant]! * 3;
      const boven = Math.max(plek[p + 1]!, plek[q + 1]!);
      const binnen = [0, 1, 2].reduce((som, a) => som + vorm.normaal[i * 3 + a]! * (plek[punt + a]! - plek[p + a]!), 0);
      const soort = soortRand(eigen, ander, i, vorm, Math.abs(dy), eigen === SOORT.dak && plek[punt + 1]! > boven + 0.05, binnen < 0);
      // Een kleine marge houdt het hele getal heel als de kaart tussen hoeken rekent.
      for (let h = 0; h < 3; h++) rand[i * 9 + h * 3 + k] = soort * RANDSTAP + 0.02 + (h === k ? Math.min(RAND_VER, hoogte) : 0);
    }
  });
  return rand;
}

/** Meet een gebouw op. `driehoeken` zijn de beginplekken in de index. */
export function meetPand(plek: Plekken, index: Uint32Array, driehoeken: number[]): Pandvorm {
  const maten = meetDriehoeken(plek, index, driehoeken);
  const { soort, normaal, oppervlak, grond, top } = maten;
  const { muren, muur } = voegMuren(plek, index, driehoeken, soort, normaal, grond);
  zoekGoten(plek, index, driehoeken, muur, muren, grond);
  let [grondvlak, schuin, x, z] = [0, 0, 0, 0];
  driehoeken.forEach((d, i) => {
    if (soort[i] !== SOORT.dak) return;
    const omhoog = normaal[i * 3 + 1]!;
    const vlak = oppervlak[i]! * Math.abs(omhoog);
    grondvlak += vlak;
    if (Math.abs(omhoog) < 0.985) schuin += vlak;
    x += plek[index[d]! * 3]! * vlak;
    z += plek[index[d]! * 3 + 2]! * vlak;
  });
  // De goot van het gebouw: de gemiddelde goot van de brede gevels.
  let [som, breedte] = [0, 0];
  for (const m of muren) {
    if (m.onder > 1) continue;
    som += m.goot * (m.tot - m.van);
    breedte += m.tot - m.van;
  }
  const deel = grondvlak || 1;
  return {
    driehoeken, soort, normaal, oppervlak, muur, muren, rand: meetRanden(plek, index, driehoeken, maten),
    grond, top, goot: breedte ? som / breedte : top - grond, grondvlak, schuin: schuin / deel, x: x / deel, z: z / deel,
  };
}
