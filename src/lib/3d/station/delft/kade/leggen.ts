import type { Punt } from '../../../spoor/spoorpad';
import { legVierhoek, VLAK, type Bak, type Plek, type Vlak } from '../../../omgeving/bijzonder/stationsplein/bak';
import { snijBinnen, type Driehoek } from '../../../omgeving/straat/snijUit';
import { driehoeken } from '../../../omgeving/straat/vormen';
import { BOVEN_V } from './lijn';

/** Hoogte op een plek; één getal is overal hetzelfde. */
export type Hoogte = number | ((v: number, u: number) => number);
const op = (hoogte: Hoogte, [v, u]: Punt) => (typeof hoogte === 'number' ? hoogte : hoogte(v, u));

/** In stukken van deze maat volgt een vloer of muur de helling. */
const [LANG_M, BREED_M, STUK_M] = [3, 2.5, 6];

/** Deelt een vlak in vakken, zodat elk hoekpunt zijn eigen hoogte krijgt. Tussen `fijn[0]` en `fijn[1]` ook in de breedte. */
export function vakken(vlak: readonly Punt[], fijn?: readonly [number, number]): Driehoek[] {
  const alles = driehoeken([[...vlak]]);
  const [vs, us] = [vlak.map(([v]) => v), vlak.map(([, u]) => u)];
  const [v0, v1, u0, u1] = [Math.min(...vs), Math.max(...vs), Math.min(...us), Math.max(...us)];
  const uit: Driehoek[] = [];
  for (let u = Math.floor(u0 / LANG_M) * LANG_M; u < u1; u += LANG_M) {
    const smal = fijn !== undefined && u < fijn[1] && u + LANG_M > fijn[0];
    // Alle vloeren delen hetzelfde raster, anders steekt de ene door de andere heen. De doorgang begint te zakken bij `BOVEN_V`.
    const [begin, breed] = smal ? [BOVEN_V - Math.ceil((BOVEN_V - v0) / BREED_M) * BREED_M, BREED_M] : [v0, v1 - v0];
    for (let v = begin; v < v1 - 1e-6; v += breed) {
      uit.push(...snijBinnen(alles, [[v, u], [v + breed, u], [v + breed, u + LANG_M], [v, u + LANG_M]]));
    }
  }
  return uit;
}

/** Vloer die de helling volgt; met `onder` een plafond, van onderen gezien. */
export function legHelling(bak: Bak, delen: readonly Driehoek[], soort: Vlak, hoogte: Hoogte, onder = false) {
  for (const deel of delen) for (const punt of onder ? [...deel].reverse() : deel) {
    bak.plek.push(punt[0], op(hoogte, punt), punt[1]);
    bak.normaal.push(0, onder ? -1 : 1, 0);
    bak.vlak.push(VLAK[soort], 0);
  }
}

/** Deelt een lijn in stukken van hooguit `lang` meter. */
export const verdeelLijn = (lijn: readonly Punt[], lang = STUK_M): Punt[] => lijn.flatMap((b, i): Punt[] => {
  const a = lijn[i - 1];
  if (!a) return [b];
  const [dv, du] = [b[0] - a[0], b[1] - a[1]];
  const aantal = Math.max(1, Math.ceil(Math.hypot(dv, du) / lang));
  return Array.from({ length: aantal }, (_, k): Punt => [a[0] + (dv * (k + 1)) / aantal, a[1] + (du * (k + 1)) / aantal]);
});

/** Schuift een lijn opzij; positief is rechts van de looprichting, gezien van boven met `u` naar beneden. */
export const naast = (lijn: readonly Punt[], opzij: number): Punt[] => lijn.map((punt, i): Punt => {
  const [a, b] = [lijn[Math.max(0, i - 1)]!, lijn[Math.min(lijn.length - 1, i + 1)]!];
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [punt[0] - ((b[1] - a[1]) / lang) * opzij, punt[1] + ((b[0] - a[0]) / lang) * opzij];
});

/** Staande wand langs een lijn, zichtbaar vanaf de rechterkant (`kant` 1) of de linkerkant (-1). */
export function legWand(bak: Bak, ruw: readonly Punt[], soort: Vlak, van: Hoogte, tot: Hoogte, kant: 1 | -1) {
  let langs = 0;
  const lijn = verdeelLijn(ruw);
  lijn.slice(1).forEach((b, i) => {
    const a = lijn[i]!;
    const [dv, du] = [b[0] - a[0], b[1] - a[1]];
    const verder = langs + Math.hypot(dv, du);
    const hoeken: [Plek, Plek, Plek, Plek] = [
      [a[0], op(van, a), a[1]], [b[0], op(van, b), b[1]], [b[0], op(tot, b), b[1]], [a[0], op(tot, a), a[1]],
    ];
    const zichtbaar = hoeken[2][1] > hoeken[1][1] || hoeken[3][1] > hoeken[0][1];
    if (zichtbaar) legVierhoek(bak, hoeken, soort, [-du * kant, 0, dv * kant], [langs, verder]);
    langs = verder;
  });
}

/** Plat bovenop een muur of een band op de vloer, tussen twee evenwijdige lijnen. */
export function legBand(bak: Bak, een: readonly Punt[], ander: readonly Punt[], soort: Vlak, hoogte: Hoogte) {
  const [a, b] = [een, ander];
  a.slice(1).forEach((punt, i) => {
    const hoeken = [a[i]!, punt, b[i + 1]!, b[i]!].map((plek): Plek => [plek[0], op(hoogte, plek), plek[1]]) as [Plek, Plek, Plek, Plek];
    legVierhoek(bak, hoeken, soort, [0, 1, 0]);
  });
}
