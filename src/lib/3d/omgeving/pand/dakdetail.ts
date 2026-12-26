import { doos, type Bouwer, type Plek3, type Verf } from './bouwer';
import { toeval } from './uiterlijk/toeval';
import { MATERIAAL, PLAT_VANAF, type Pandgegevens, type Pandstijl } from './typen';
import { RAND, RANDSTAP, SOORT, type Pandvorm } from './vlakken';

interface Dak {
  bouwer: Bouwer;
  gebouw: number;
  pand: Pandgegevens;
  stijl: Pandstijl;
  vorm: Pandvorm;
  plek: Float32Array;
  index: Uint32Array;
}

const kaal = (gebouw: number, kleur: readonly [number, number, number], materiaal: number, zaad: number): Verf =>
  ({ gebouw, kleur, materiaal, detail: [0, 0, zaad, 16] });

/** Schoorsteen bij de nok. Of een huis er echt een heeft weten we niet; tot ongeveer 1985 was het gewoon. */
function zetSchoorsteen({ bouwer, gebouw, pand, stijl, vorm, plek, index }: Dak) {
  const gewoon = pand.schuin > 0.5 && pand.grondvlak > 28 && pand.grondvlak < 260 && pand.hoogte < 20 && pand.hoogte > 5;
  if (!gewoon || pand.bouwjaar > 1985 || toeval(pand.bag, 21) > 0.8) return;
  let top: Plek3 | null = null;
  for (const [i, d] of vorm.driehoeken.entries()) {
    if (vorm.soort[i] !== SOORT.dak) continue;
    for (let k = 0; k < 3; k++) {
      const p = index[d + k]! * 3;
      if (!top || plek[p + 1]! > top[1]) top = [plek[p]!, plek[p + 1]!, plek[p + 2]!];
    }
  }
  if (!top) return;
  const afstand = Math.hypot(vorm.x - top[0], vorm.z - top[2]) || 1;
  const naar = Math.min(1, 0.75 / afstand);
  const [x, z] = [top[0] + (vorm.x - top[0]) * naar, top[2] + (vorm.z - top[2]) * naar];
  const m = vorm.muren[0];
  const kleur = stijl.muurmateriaal === 'baksteen' ? stijl.muur : ([138, 84, 66] as const);
  const donker = [kleur[0] * 0.86, kleur[1] * 0.86, kleur[2] * 0.86] as const;
  const hoog = 0.75 + 0.6 * toeval(pand.bag, 22);
  const hoek = m ? Math.atan2(m.nx, m.nz) : 0;
  const steen = kaal(gebouw, donker, MATERIAAL.baksteen, stijl.zaad);
  const maat: Plek3 = [0.55, 0.7 + hoog, 0.8 + 0.5 * toeval(pand.bag, 23)];
  doos(bouwer, [x, top[1] - 0.7, z], maat, hoek, steen, kaal(gebouw, [96, 90, 86], MATERIAAL.beton, stijl.zaad));
}

/** Installaties en lichtkoepels op platte daken. Aantal en plek zijn nagemaakt. */
function zetInstallaties({ bouwer, gebouw, pand, stijl, vorm, plek, index }: Dak) {
  const zaad = stijl.zaad;
  let over = Math.min(14, Math.floor(pand.grondvlak / 110) + (pand.grondvlak > 35 ? 1 : 0));
  const m = vorm.muren[0];
  const hoek = m ? Math.atan2(m.nx, m.nz) : 0;
  for (const [i, d] of vorm.driehoeken.entries()) {
    if (over <= 0) return;
    if (vorm.soort[i] !== SOORT.dak || vorm.normaal[i * 3 + 1]! < 0.99 || vorm.oppervlak[i]! < 14) continue;
    const [a, b, c] = [0, 1, 2].map((k) => index[d + k]! * 3) as [number, number, number];
    const zijde = (p: number, q: number) => Math.hypot(plek[p]! - plek[q]!, plek[p + 2]! - plek[q + 2]!);
    const [la, lb, lc] = [zijde(b, c), zijde(a, c), zijde(a, b)];
    const omtrek = la + lb + lc;
    const straal = (2 * vorm.oppervlak[i]!) / omtrek;
    if (straal < 1.3) continue;
    // Het midden van de grootste cirkel in de driehoek ligt altijd vrij van de dakrand.
    const midden = (k: number) => (la * plek[a + k]! + lb * plek[b + k]! + lc * plek[c + k]!) / omtrek;
    const sleutel = `${pand.bag}${i}`;
    const getal = toeval(sleutel, 31);
    const groot = straal > 2.6 && pand.hoogte > 7 && pand.grondvlak > 220;
    const maat: Plek3 = groot && getal < 0.65
      ? [1.6 + 2.2 * toeval(sleutel, 32), 0.9 + 1.1 * toeval(sleutel, 33), 1.2 + toeval(sleutel, 34)]
      : [1.1, 0.28, 1.1 + 0.7 * Math.round(toeval(sleutel, 35))];
    const koepel = maat[1] < 0.4;
    const grijs = 150 + 50 * getal;
    const verf = koepel ? kaal(gebouw, [206, 208, 206], MATERIAAL.stuc, zaad)
      : kaal(gebouw, [grijs, grijs + 3, grijs + 4], MATERIAAL.trapdak, zaad);
    doos(bouwer, [midden(0), midden(1) - 0.02, midden(2)], maat, hoek, verf, koepel ? { ...verf, materiaal: MATERIAAL.glasdak } : verf);
    over--;
  }
}

/** Goot onder schuine daken en een opstaande rand langs platte daken. */
function zetGoten({ bouwer, gebouw, pand, stijl, vorm, plek, index }: Dak) {
  const wit = pand.bouwjaar < 2000 && stijl.kozijn !== 'antraciet';
  const goot = kaal(gebouw, wit ? [222, 219, 208] : [112, 116, 120], MATERIAAL.stuc, stijl.zaad);
  const zink = kaal(gebouw, pand.bouwjaar > 1990 ? [104, 107, 110] : [150, 152, 150], MATERIAAL.stuc, stijl.zaad);
  vorm.driehoeken.forEach((d, i) => {
    if (vorm.soort[i] !== SOORT.dak || vorm.normaal[i * 3 + 1]! < 0) return;
    const plat = vorm.normaal[i * 3 + 1]! > PLAT_VANAF;
    for (let k = 0; k < 3; k++) {
      if (Math.floor(vorm.rand[i * 9 + ((k + 1) % 3) * 3 + k]! / RANDSTAP) !== RAND.goot) continue;
      const [p, q, r] = [index[d + ((k + 1) % 3)]! * 3, index[d + ((k + 2) % 3)]! * 3, index[d + k]! * 3];
      const [dx, dz] = [plek[q]! - plek[p]!, plek[q + 2]! - plek[p + 2]!];
      const lengte = Math.hypot(dx, dz);
      if (lengte < 0.5) continue;
      let [ux, uz] = [dz / lengte, -dx / lengte];
      if ((plek[r]! - plek[p]!) * ux + (plek[r + 2]! - plek[p + 2]!) * uz > 0) [ux, uz] = [-ux, -uz];
      const y = (plek[p + 1]! + plek[q + 1]!) / 2;
      const uit = plat ? 0.05 : 0.2;
      const midden: Plek3 = [
        (plek[p]! + plek[q]!) / 2 + ux * (uit - 0.11), y - (plat ? 0.14 : 0.15), (plek[p + 2]! + plek[q + 2]!) / 2 + uz * (uit - 0.11),
      ];
      doos(bouwer, midden, [lengte + 0.04, plat ? 0.36 : 0.17, 0.22], Math.atan2(ux, uz), plat ? zink : goot);
    }
  });
}

export function zetDakdetail(dak: Dak) {
  zetGoten(dak);
  zetSchoorsteen(dak);
  zetInstallaties(dak);
}
