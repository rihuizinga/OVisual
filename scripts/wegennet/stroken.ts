import { maakBocht } from '../../src/lib/wegen/bocht.ts';

export type Plek = [x: number, z: number];

export interface Weg {
  van: number;
  naar: number;
  eenRichting: boolean;
  erf: boolean;
  /** In meters. */
  lijn: Plek[];
}

export interface Rijstrook {
  van: number;
  naar: number;
  weg: number;
  erf: boolean;
  punten: Plek[];
  verder: number[];
  /** Hierna houdt de kaart op, maar de weg niet. */
  uit: boolean;
}

const STAP_M = 2;
/** Zo ver opzij zoeken we de rand van de weg, en zo precies. */
const [OPZIJ_M, PRECIES_M] = [5, 0.25];
/** Smaller kunnen auto's elkaar niet voorbij: dan rijdt het verkeer er één kant op. */
const TWEE_AUTOS_M = 4.8;
/** Zo ver blijft het midden van een auto van de rand, en van het midden van de weg. */
const [RAND_M, MIDDEN_M] = [1.05, 0.95];
const HELFT_M = 1.75;
/** Zo ver voor een kruising houdt een strook op; de rest is bocht. */
const [KRUISING_M, KNIK_M] = [5.5, 1.5];
/** Zo veel van een strook en een bocht ligt op de rijbaan. */
const [STROOK_DEEL, BOCHT_DEEL] = [0.7, 0.95];
/** Zo vaak proberen we elke smalle straat andersom. */
const RONDES = 4;
/** Zo ver blijft een wachtende auto van de bocht van een ander; hooguit zo vaak gaat er een punt af. */
const [STREEP_M, STREEP_KEER, MIN_PUNTEN] = [2.4, 4, 4];
/** Scherper dan dit is keren. */
const KEREN = Math.cos((135 * Math.PI) / 180);

export type OpWeg = (plek: Plek) => boolean;
/** `rijbaan` voor de breedte van de weg, `over` ook voor oversteken, fietspaden en trambanen die de weg kruisen. */
export interface Vlakken { rijbaan: OpWeg; over: OpWeg }

const lengte = (lijn: readonly Plek[]) => lijn.slice(1).reduce((som, [x, z], i) => som + Math.hypot(x - lijn[i]![0], z - lijn[i]![1]), 0);

/** Punten om de paar meter langs een lijn, tussen `van` en `tot`. */
function verdeel(lijn: readonly Plek[], van: number, tot: number): Plek[] {
  const aantal = Math.max(2, Math.ceil((tot - van) / STAP_M));
  const uit: Plek[] = [];
  let [i, eerder] = [0, 0];
  for (let k = 0; k <= aantal; k++) {
    const doel = van + ((tot - van) * k) / aantal;
    let stuk = Math.hypot(lijn[i + 1]![0] - lijn[i]![0], lijn[i + 1]![1] - lijn[i]![1]);
    while (eerder + stuk < doel && i < lijn.length - 2) {
      eerder += stuk;
      i++;
      stuk = Math.hypot(lijn[i + 1]![0] - lijn[i]![0], lijn[i + 1]![1] - lijn[i]![1]);
    }
    const t = stuk ? Math.min(1, (doel - eerder) / stuk) : 0;
    uit.push([lijn[i]![0] + (lijn[i + 1]![0] - lijn[i]![0]) * t, lijn[i]![1] + (lijn[i + 1]![1] - lijn[i]![1]) * t]);
  }
  return uit;
}

/** Naar rechts, haaks op de lijn. */
function rechts(punten: readonly Plek[], i: number): Plek {
  const [a, b] = [punten[Math.max(0, i - 1)]!, punten[Math.min(punten.length - 1, i + 1)]!];
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [-(b[1] - a[1]) / lang, (b[0] - a[0]) / lang];
}

function totRand([x, z]: Plek, [rx, rz]: Plek, opWeg: OpWeg): number {
  for (let ver = 0; ver < OPZIJ_M; ver += PRECIES_M) if (!opWeg([x + rx * ver, z + rz * ver])) return ver;
  return OPZIJ_M;
}

const gemiddeld = (rij: readonly number[]) => rij.reduce((som, getal) => som + getal, 0) / rij.length;
const venster = (rij: readonly number[], i: number, om: number) => rij.slice(Math.max(0, i - om), i + om + 1);
const midden = (rij: readonly number[]) => [...rij].sort((a, b) => a - b)[Math.floor(rij.length / 2)]!;
/** Zijstraten en inritten maken de weg even breder; daar slingert een auto niet naartoe. */
const rustig = (rij: readonly number[]) => rij.map((_, i) => gemiddeld(venster(rij.map((__, j) => Math.min(...venster(rij, j, 3))), i, 4)));

const deelOp = (punten: readonly Plek[], op: OpWeg) => gemiddeld(punten.map((plek) => (op(plek) ? 1 : 0)));

/** De stroken van één stuk weg: heen, en terug als dat mag en past. */
export function strokenVan(
  weg: Weg, nummer: number, takken: (knoop: number) => number, { rijbaan, over }: Vlakken, om: boolean,
): Rijstrook[] {
  const lang = lengte(weg.lijn);
  const af = (knoop: number) => Math.min(takken(knoop) > 2 ? KRUISING_M : KNIK_M, lang * 0.35);
  const hart = verdeel(weg.lijn, af(weg.van), lang - af(weg.naar));
  const kanten = hart.map((_, i) => rechts(hart, i));
  const naarRechts = rustig(hart.map((plek, i) => totRand(plek, kanten[i]!, rijbaan)));
  const naarLinks = rustig(hart.map((plek, i) => totRand(plek, [-kanten[i]![0], -kanten[i]![1]], rijbaan)));
  const breed = midden(hart.map((_, i) => naarRechts[i]! + naarLinks[i]!));
  const samen = weg.eenRichting || weg.erf || breed < TWEE_AUTOS_M;
  const schuif = (opzij: (rand: number, ander: number) => number, kant: 1 | -1): Plek[] => {
    const punten = hart.map(([x, z], i): Plek => {
      const [rand, ander] = kant === 1 ? [naarRechts[i]!, naarLinks[i]!] : [naarLinks[i]!, naarRechts[i]!];
      const ver = opzij(rand, ander) * kant;
      return [x + kanten[i]![0] * ver, z + kanten[i]![1] * ver];
    });
    return kant === 1 ? punten : punten.reverse();
  };
  const helft = (rand: number, ander: number) => Math.max(MIDDEN_M, Math.min(rand - RAND_M, rand - Math.min(HELFT_M, (rand + ander) / 4)));
  const strook = (punten: Plek[], van: number, naar: number): Rijstrook[] => {
    const past = deelOp(punten, rijbaan) >= STROOK_DEEL && deelOp(punten, over) === 1;
    return past ? [{ van, naar, weg: nummer, erf: weg.erf, punten, verder: [], uit: false }] : [];
  };
  const inHetMidden = (rand: number, ander: number) => (rand - ander) / 2;
  if (samen && om && !weg.eenRichting) return strook(schuif(inHetMidden, -1), weg.naar, weg.van);
  if (samen) return strook(schuif(inHetMidden, 1), weg.van, weg.naar);
  return [...strook(schuif(helft, 1), weg.van, weg.naar), ...strook(schuif(helft, -1), weg.naar, weg.van)];
}

/** Kun je hier netjes van de ene in de andere strook rijden? */
function sluitAan(a: Rijstrook, b: Rijstrook, over: OpWeg): boolean {
  if (a.naar !== b.van || a.weg === b.weg) return false;
  const [p, q, r, s] = [a.punten.at(-2)!, a.punten.at(-1)!, b.punten[0]!, b.punten[1]!];
  const [ax, az, bx, bz] = [q[0] - p[0], q[1] - p[1], s[0] - r[0], s[1] - r[1]];
  if ((ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz)) < KEREN) return false;
  return deelOp(maakBocht(a.punten, b.punten), over) >= BOCHT_DEEL;
}

/** Laat weg wat doodloopt, zodat verkeer altijd door kan rijden. */
function snoei(alle: readonly Rijstrook[], buren: ReadonlyMap<Rijstrook, readonly Rijstrook[]>): Rijstrook[] {
  let stroken = [...alle];
  for (let was = -1; was !== stroken.length;) {
    was = stroken.length;
    const over = new Set(stroken);
    stroken = stroken.filter((a) => a.uit || buren.get(a)!.some((b) => over.has(b)));
  }
  return stroken;
}

/** Wie wacht, mag niet in de bocht van een ander staan. Daarom houdt een strook soms eerder op. */
function zetStreep(stroken: Rijstrook[]): void {
  const bochten = () => stroken.flatMap((a, van) =>
    a.verder.map((naar) => ({ van, naar, punten: maakBocht(a.punten, stroken[naar]!.punten) })));
  for (let keer = 0; keer < STREEP_KEER; keer++) {
    const alle = bochten();
    stroken.forEach(({ punten }, i) => {
      const [x, z] = punten.at(-1)!;
      const vol = alle.some((bocht) => bocht.van !== i && bocht.naar !== i
        && bocht.punten.some(([a, b]) => Math.hypot(a - x, b - z) < STREEP_M));
      if (vol && punten.length > MIN_PUNTEN) punten.pop();
    });
  }
}

/** Alle stroken, met waar je verder kunt. In smalle straten kiest dit de kant waarmee de meeste straten meedoen. */
export function maakStroken(wegen: readonly Weg[], vlakken: Vlakken): Rijstrook[] {
  const tel = new Map<number, number>();
  for (const { van, naar } of wegen) for (const knoop of [van, naar]) tel.set(knoop, (tel.get(knoop) ?? 0) + 1);
  const opKaart = ({ lijn }: Weg) => deelOp(verdeel(lijn, 0, lengte(lijn)), vlakken.over) >= 0.4;
  const buiten = new Set(wegen.filter((weg) => !opKaart(weg)).flatMap(({ van, naar }) => [van, naar]));
  const opties = wegen.map((weg, i) => [false, true].map((om) =>
    strokenVan(weg, i, (knoop) => tel.get(knoop) ?? 0, vlakken, om).map((strook) => ({ ...strook, uit: buiten.has(strook.naar) }))));
  const alle = opties.flat(2);
  const buren = new Map(alle.map((a) => [a, alle.filter((b) => sluitAan(a, b, vlakken.over))]));
  const kant = opties.map(() => 0);
  const meters = (stroken: readonly Rijstrook[]) => stroken.reduce((som, { punten }) => som + lengte(punten), 0);
  const kies = () => snoei(opties.flatMap((optie, i) => optie[kant[i]!]!), buren);
  let best = meters(kies());
  for (let ronde = 0; ronde < RONDES; ronde++) {
    for (const [i, [heen, terug]] of opties.entries()) {
      if (heen!.length !== 1 || heen![0]!.van === terug![0]?.van) continue;
      kant[i] = 1 - kant[i]!;
      const nieuw = meters(kies());
      if (nieuw >= best) best = nieuw;
      else kant[i] = 1 - kant[i]!;
    }
  }
  const stroken = kies();
  const nummers = new Map(stroken.map((strook, i) => [strook, i]));
  const klaar = stroken.map((a) => ({ ...a, punten: [...a.punten], verder: buren.get(a)!.flatMap((b) => nummers.get(b) ?? []) }));
  zetStreep(klaar);
  return klaar;
}
