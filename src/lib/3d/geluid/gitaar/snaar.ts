import { band, maakGolf, maakToeval, opPiek, zacht, type Golf } from '../klank/dsp';
import { hertz } from '../piano/snaar';

/** Eén berekende klank dient voor drie halve tonen: de rest speelt hem iets sneller of trager af. */
const [LAAGSTE, STAP] = [40, 3];
/** De hoogste klank: hoger speelt niemand op straat. */
const SNAREN = 16;
export const gitaarsnaarVan = (toets: number) => Math.min(SNAREN - 1, Math.max(0, Math.round((toets - LAAGSTE) / STAP)));
export const gitaartoonVan = (nr: number) => LAAGSTE + nr * STAP;

/** Hier plukt de vinger, als deel van de snaar; boventonen met daar een knoop hoor je bijna niet. */
const PLUKPLEK = 0.19;
/** Het hout zingt mee: [hertz, scherpte, sterkte]. De eerste twee zijn de lucht in de kast en het bovenblad. */
const KAST = [[104, 3.5, 0.75], [205, 4, 0.7], [390, 3, 0.35], [2300, 1.2, 0.22]] as const;

const duurVan = (toets: number) => Math.max(1.3, 3 - (toets - LAAGSTE) * 0.036);

/** Het rukje van de vinger: een stukje ruis zo lang als de snaar, met een gat waar de vinger zat. */
function pluk(lang: number, toeval: () => number): Float32Array {
  const ruis = Float32Array.from({ length: lang }, () => toeval() * 2 - 1);
  const terug = Math.max(1, Math.round(lang * PLUKPLEK));
  let glad = 0;
  const uit = ruis.map((x, i) => {
    // Een vingertop is zacht, dus de scherpste rand gaat eraf.
    glad += ((x - ruis[(i + lang - terug) % lang]!) - glad) * 0.55;
    return glad;
  });
  const midden = uit.reduce((som, x) => som + x, 0) / lang;
  return uit.map((x) => x - midden);
}

/**
 * Gitaartoon, helemaal uitgerekend: een golfje dat rondloopt in de snaar en elk rondje iets doffer wordt, en het hout dat
 * meezingt. Geen opname van een gitaar, en ook niet daarvan afgeleid.
 */
export function gitaartoon(rate: number, nr: number): Golf {
  const toets = gitaartoonVan(nr);
  const [hz, duur] = [hertz(toets), duurVan(toets)];
  // Een hoge snaar gaat veel vaker rond en wordt dus per rondje minder doffer. Dat middelen kost ook een stukje tijd; wat er
  // achter de komma overblijft regelt `deel`, anders is de toon vals.
  const dof = Math.min(0.5, 38 / hz);
  const rondje = rate / hz - dof;
  const lang = Math.floor(rondje);
  const deel = rondje - lang;
  // Dit filter vertraagt alleen en dempt niet; gewoon middelen maakt hoge snaren te snel stil.
  const c = (1 - deel) / (1 + deel);
  const snaar = pluk(lang, maakToeval(900 + toets));
  // Na een derde van de duur is er nog ruim een tiende over.
  const houd = 0.1 ** (1 / (hz * duur * 0.55));
  const hout = KAST.map(([midden, q, kracht]) => ({ kracht, filter: band(midden, rate, q) }));
  let [vorige, eerder, uit, plek] = [0, 0, 0, 0];
  return opPiek(maakGolf(duur, rate, (t) => {
    const nu = snaar[plek]!;
    const doffer = (nu * (1 - dof) + vorige * dof) * houd;
    vorige = nu;
    uit = c * doffer + eerder - c * uit;
    eerder = doffer;
    snaar[plek] = uit;
    plek = (plek + 1) % snaar.length;
    const kaal = nu * zacht(0, 0.0015, t) * zacht(duur, duur * 0.8, t);
    return kaal * 0.6 + hout.reduce((som, { kracht, filter }) => som + filter(kaal) * kracht, 0);
  }), rate, 0.7);
}
