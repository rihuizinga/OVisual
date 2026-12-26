import type { Kleurvlakken } from './kleurvlakken';

export type Punt = readonly [x: number, y: number];

/** Een vloeiende grens tussen twee kleurvlakken, met de kleurnummers links en rechts als je hem volgt (y loopt omlaag). */
export interface Randlijn {
  punten: Punt[];
  links: number;
  rechts: number;
}

/** Zover mag de lijn van de trapjes afwijken, in punten van de tekening. */
const SPELING = 0.62;
/** Zoveel mag er daarna nog af om punten te sparen. */
const FIJN = 0.06;
/** Vanaf deze lengte is een rand zeker recht bedoeld. */
const [LANG, UITLOOP] = [28, 3];
/** Zo lang is een rechte rand minstens, en zo ver gaat hij aan elk eind de hoek om. */
const [RECHT, FLINK] = [4, 3];
/** Vanaf deze knik is het een echte hoek; die blijft bijna scherp. */
const HOEK = Math.PI / 3.2;
const HOEK_RONDING = 0.5;
/** Zoveel punten mag een flauwe bocht hooguit van zijn knik af komen te liggen. */
const AFSNIJDEN = 0.5;

/** Laat punten weg die minder dan `speling` van de rechte lijn liggen. */
export function vereenvoudig(punten: Punt[], speling: number): Punt[] {
  if (punten.length < 3) return punten;
  const houd = new Uint8Array(punten.length);
  houd[0] = houd[punten.length - 1] = 1;
  const stapel: [number, number][] = [[0, punten.length - 1]];
  while (stapel.length) {
    const [a, b] = stapel.pop()!;
    const [[ax, ay], [bx, by]] = [punten[a]!, punten[b]!];
    const lang = Math.hypot(bx - ax, by - ay);
    let [verst, plek] = [speling, -1];
    for (let i = a + 1; i < b; i++) {
      const [x, y] = punten[i]!;
      const af = lang < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / lang;
      if (af > verst) [verst, plek] = [af, i];
    }
    if (plek < 0) continue;
    houd[plek] = 1;
    stapel.push([a, plek], [plek, b]);
  }
  return punten.filter((_, i) => houd[i]);
}

/** Snijdt elke knik af: een flauwe bocht wordt rond, een echte hoek blijft een hoek. */
export function rondAf(punten: Punt[], gesloten: boolean): Punt[] {
  if (punten.length < 3) return punten;
  const ring = gesloten ? punten.slice(0, -1) : punten;
  const n = ring.length;
  const uit: Punt[] = gesloten ? [] : [ring[0]!];
  for (let i = gesloten ? 0 : 1; i < (gesloten ? n : n - 1); i++) {
    const [voor, hier, na] = [ring[(i + n - 1) % n]!, ring[i]!, ring[(i + 1) % n]!];
    const [ax, ay, bx, by] = [hier[0] - voor[0], hier[1] - voor[1], na[0] - hier[0], na[1] - hier[1]];
    const [la, lb] = [Math.hypot(ax, ay), Math.hypot(bx, by)];
    const knik = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
    const ver = (lang: number) => {
      const stuk = knik > HOEK ? Math.min(HOEK_RONDING, lang / 3) : Math.min(lang / 4, AFSNIJDEN / Math.tan(knik / 2 + 1e-3));
      return stuk / Math.max(lang, 1e-6);
    };
    uit.push([hier[0] - ax * ver(la), hier[1] - ay * ver(la)], [hier[0] + bx * ver(lb), hier[1] + by * ver(lb)]);
  }
  uit.push(gesloten ? uit[0]! : ring[n - 1]!);
  return uit;
}

/**
 * Hoeken van echte rechte randen. In een trapje is elke tree maar één punt hoog; een rand die aan beide kanten een flinke hoek om gaat,
 * is recht bedoeld en blijft precies waar hij staat.
 */
export function vasteHoeken(pad: Punt[]): Set<number> {
  const runs: [number, number][] = [];
  let begin = 0;
  for (let i = 1; i < pad.length; i++) {
    const [a, b, c] = [pad[i - 1]!, pad[i]!, pad[i + 1]];
    if (c && Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 1e-6) continue;
    runs.push([begin, i]);
    begin = i;
  }
  const n = runs.length;
  const rond = pad[0]![0] === pad.at(-1)![0] && pad[0]![1] === pad.at(-1)![1];
  const run = (nummer: number) => runs[rond ? (nummer + n) % n : nummer];
  const lang = (nummer: number) => (run(nummer) ? run(nummer)![1] - run(nummer)![0] : Infinity);
  /** Welke kant de lijn op draait tussen deze rand en de volgende. */
  const draai = (nummer: number) => {
    const [a, b] = [run(nummer), run(nummer + 1)].map((een) => een && een.map((plek) => pad[plek]!)) as (Punt[] | undefined)[];
    return a && b ? Math.sign((a[1]![0] - a[0]![0]) * (b[1]![1] - b[0]![1]) - (a[1]![1] - a[0]![1]) * (b[1]![0] - b[0]![0])) : 0;
  };
  // Een tree van een trap draait heen en weer; de zijde van een rechthoek, hoe dun ook, twee keer dezelfde kant op.
  const isZijde = (nummer: number) => draai(nummer - 1) !== 0 && draai(nummer - 1) === draai(nummer);
  const vast = new Set([0, pad.length - 1]);
  runs.forEach(([van, tot], nummer) => {
    if (tot - van >= RECHT && lang(nummer - 1) >= FLINK && lang(nummer + 1) >= FLINK) vast.add(van).add(tot);
    if (tot - van >= RECHT && isZijde(nummer) && (isZijde(nummer - 1) || isZijde(nummer + 1))) {
      if (isZijde(nummer - 1)) vast.add(van);
      if (isZijde(nummer + 1)) vast.add(tot);
    }
  });
  // Een lange rechte rand ligt vast, op een stukje bij de einden na waar hij in een bocht mag overgaan.
  for (const [van, tot] of runs) if (tot - van >= LANG) vast.add(van + UITLOOP).add(tot - UITLOOP);
  return vast;
}

/** Trekt een lijn strak als een touwtje, waarbij elk punt binnen de speling van zijn oude plek blijft. */
export function trekStrak(punten: Punt[], gesloten: boolean): Punt[] {
  const n = punten.length;
  if (n < 3) return punten;
  const vast = Float64Array.from(punten.flat());
  let [oud, nu] = [vast.slice(), vast.slice()];
  const [eerste, laatste] = gesloten ? [0, n] : [1, n - 1];
  for (const stap of [16, 8, 4, 2, 1, 8, 4, 2, 1]) {
    if (stap > 1 && stap * 2 > n) continue;
    for (let keer = 0; keer < 8; keer++) {
      [oud, nu] = [nu, oud];
      for (let i = eerste; i < laatste; i++) {
        const sprong = gesloten ? stap : Math.min(stap, i, n - 1 - i);
        const [voor, na] = [((i - sprong + n) % n) * 2, ((i + sprong) % n) * 2];
        const dx = (oud[voor]! + oud[na]!) / 2 - vast[i * 2]!;
        const dy = (oud[voor + 1]! + oud[na + 1]!) / 2 - vast[i * 2 + 1]!;
        const ver = dx * dx + dy * dy;
        const deel = ver > SPELING * SPELING ? SPELING / Math.sqrt(ver) : 1;
        nu[i * 2] = vast[i * 2]! + dx * deel;
        nu[i * 2 + 1] = vast[i * 2 + 1]! + dy * deel;
      }
    }
  }
  return punten.map((_, i) => [nu[i * 2]!, nu[i * 2 + 1]!]);
}

/** Van hoekpunten van de trapjes naar een vloeiende lijn; een ring eindigt op zijn beginpunt. */
function maakVloeiend(pad: Punt[], gesloten: boolean): Punt[] {
  const midden = (i: number): Punt => [(pad[i]![0] + pad[i + 1]![0]) / 2, (pad[i]![1] + pad[i + 1]![1]) / 2];
  const vast = [...vasteHoeken(pad)].sort((a, b) => a - b);
  if (gesloten && vast.length === 2) {
    const ring = trekStrak(Array.from({ length: pad.length - 1 }, (_, i) => midden(i)), true);
    return rondAf(vereenvoudig([...ring, ring[0]!], FIJN), true);
  }
  const uit: Punt[] = [pad[vast[0]!]!];
  for (let k = 1; k < vast.length; k++) {
    const [van, tot] = [vast[k - 1]!, vast[k]!];
    const stuk = [pad[van]!, ...Array.from({ length: tot - van }, (_, i) => midden(van + i)), pad[tot]!];
    uit.push(...vereenvoudig(trekStrak(stuk, false), FIJN).slice(1));
  }
  return rondAf(rondAf(uit, gesloten), gesloten);
}

const RICHTINGEN = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** Volgt alle grenzen tussen kleurvlakken, van kruispunt naar kruispunt of helemaal rond, en maakt er vloeiende lijnen van. */
export function vindRandlijnen({ width, height, nummers }: Kleurvlakken): Randlijn[] {
  const op = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? -1 : nummers[y * width + x]!);
  /** Kleur links en rechts van een stap vanaf hoekpunt `[x, y]`. */
  const zijden = (x: number, y: number, r: number): [number, number] =>
    r === 0 ? [op(x, y - 1), op(x, y)] : r === 1 ? [op(x, y), op(x - 1, y)] : r === 2 ? [op(x - 1, y), op(x - 1, y - 1)]
      : [op(x - 1, y - 1), op(x, y - 1)];
  const isRand = (x: number, y: number, r: number) => {
    const [links, rechts] = zijden(x, y, r);
    return links !== rechts && links >= 0 && rechts >= 0;
  };
  const rij = width + 1;
  const gehad = new Uint8Array(rij * (height + 1) * 4);
  const uitgangen = (x: number, y: number) => [0, 1, 2, 3].filter((r) => isRand(x, y, r));
  const lijnen: Randlijn[] = [];

  function volg(x0: number, y0: number, r0: number) {
    const [links, rechts] = zijden(x0, y0, r0);
    let [x, y, r] = [x0, y0, r0];
    const pad: Punt[] = [[x0, y0]];
    for (;;) {
      const [dx, dy] = RICHTINGEN[r]!;
      gehad[(y * rij + x) * 4 + r] = 1;
      [x, y] = [x + dx, y + dy];
      pad.push([x, y]);
      gehad[(y * rij + x) * 4 + ((r + 2) % 4)] = 1;
      const verder = uitgangen(x, y);
      const gesloten = verder.length === 2 && x === x0 && y === y0;
      if (verder.length !== 2 || gesloten) return void lijnen.push({ punten: maakVloeiend(pad, gesloten), links, rechts });
      r = verder.find((uit) => uit !== (r + 2) % 4)!;
    }
  }

  for (const rond of [false, true]) {
    for (let y = 0; y <= height; y++) {
      for (let x = 0; x <= width; x++) {
        const uit = uitgangen(x, y);
        if (!uit.length || (uit.length === 2 && !rond)) continue;
        for (const r of uit) if (!gehad[(y * rij + x) * 4 + r]) volg(x, y, r);
      }
    }
  }
  return lijnen;
}
