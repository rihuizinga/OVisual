/** Meters rond het midden: x naar oost, z naar zuid. */
type Punt = readonly [x: number, z: number];

/** Punten op een halve centimeter: buren op de kaart delen zo precies dezelfde hoekpunten. */
const STAP = 0.005;
const BREED = 2 ** 22;

type Sleutel = number;
const sleutel = ([x, z]: Punt): Sleutel => (Math.round(x / STAP) + BREED / 2) * BREED + Math.round(z / STAP) + BREED / 2;

/** Afstand in het kwadraat van p tot het lijnstuk a-b. */
function naast(p: Punt, a: Punt, b: Punt): number {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return (a[0] + t * dx - p[0]) ** 2 + (a[1] + t * dz - p[1]) ** 2;
}

/** Laat punten weg die minder dan `speling` meter naast de lijn liggen; begin en eind blijven. */
export function dunUit(lijn: readonly Punt[], speling: number): Punt[] {
  const blijft = new Uint8Array(lijn.length);
  blijft[0] = blijft[lijn.length - 1] = 1;
  const stapel: [number, number][] = [[0, lijn.length - 1]];
  for (let deel = stapel.pop(); deel; deel = stapel.pop()) {
    const [a, b] = deel;
    let [verst, afstand] = [-1, speling * speling];
    for (let i = a + 1; i < b; i++) {
      const d = naast(lijn[i]!, lijn[a]!, lijn[b]!);
      if (d > afstand) [verst, afstand] = [i, d];
    }
    if (verst < 0) continue;
    blijft[verst] = 1;
    stapel.push([a, verst], [verst, b]);
  }
  return lijn.filter((_, i) => blijft[i]);
}

/** Zonder dubbele punten en zonder herhaling van het eerste punt aan het eind. */
function schoon(ring: readonly Punt[]): Punt[] {
  const uit = ring.filter((punt, i) => i === 0 || sleutel(punt) !== sleutel(ring[i - 1]!));
  while (uit.length > 1 && sleutel(uit[0]!) === sleutel(uit.at(-1)!)) uit.pop();
  return uit;
}

/** Punten waar een ring niet dezelfde twee buren heeft als een andere ring: daar komen grenzen bij elkaar. */
function zoekKnopen(ringen: readonly Punt[][]): Set<Sleutel> {
  const buren = new Map<Sleutel, [Sleutel, Sleutel]>();
  const knopen = new Set<Sleutel>();
  for (const ring of ringen) {
    const n = ring.length;
    ring.forEach((punt, i) => {
      const [hier, a, b] = [sleutel(punt), sleutel(ring[(i + n - 1) % n]!), sleutel(ring[(i + 1) % n]!)];
      const paar: [Sleutel, Sleutel] = a < b ? [a, b] : [b, a];
      const eerder = buren.get(hier);
      if (!eerder) buren.set(hier, paar);
      else if (eerder[0] !== paar[0] || eerder[1] !== paar[1]) knopen.add(hier);
    });
  }
  return knopen;
}

/** Zelfde stuk grens, zelfde uitkomst, van welke kant je ook komt. */
function dunGrensUit(grens: Punt[], speling: number): Punt[] {
  const [a, b] = [sleutel(grens[0]!), sleutel(grens.at(-1)!)];
  const omgekeerd = a > b || (a === b && sleutel(grens[1]!) > sleutel(grens.at(-2)!));
  if (!omgekeerd) return dunUit(grens, speling);
  return dunUit([...grens].reverse(), speling).reverse();
}

function dunRingUit(ring: Punt[], knopen: Set<Sleutel>, speling: number): Punt[] {
  let begin = ring.findIndex((punt) => knopen.has(sleutel(punt)));
  // Een eiland zonder buren begint altijd op hetzelfde punt.
  if (begin < 0) begin = ring.reduce((beste, punt, i) => (sleutel(punt) < sleutel(ring[beste]!) ? i : beste), 0);
  const rond = [...ring.slice(begin), ...ring.slice(0, begin), ring[begin]!];
  const uit: Punt[] = [];
  let van = 0;
  for (let i = 1; i < rond.length; i++) {
    if (i < rond.length - 1 && !knopen.has(sleutel(rond[i]!))) continue;
    uit.push(...dunGrensUit(rond.slice(van, i + 1), speling).slice(0, -1));
    van = i;
  }
  return uit;
}

/**
 * Maakt grenzen eenvoudiger zonder dat er kieren ontstaan: een grens tussen twee stukken grond wordt aan beide kanten
 * precies hetzelfde. Ringen die te klein worden vallen weg; valt de buitenrand weg, dan blijft er niets over.
 */
export function vereenvoudig(delen: readonly (readonly Punt[][])[], speling: number): Punt[][][] {
  const netjes = delen.map((ringen) => ringen.map(schoon));
  const knopen = zoekKnopen(netjes.flat().filter((ring) => ring.length > 2));
  return netjes.map((ringen) => {
    const uit = ringen.map((ring) => (ring.length > 2 ? dunRingUit(ring, knopen, speling) : []));
    return uit[0] && uit[0].length > 2 ? uit.filter((ring) => ring.length > 2) : [];
  });
}

/** Vaste naam voor een zijde, los van de looprichting. */
export function zijde(a: Punt, b: Punt): string {
  const [i, j] = [sleutel(a), sleutel(b)];
  return i < j ? `${i}_${j}` : `${j}_${i}`;
}

/** Oppervlak in vierkante meters; positief als de ring met de klok mee loopt, met x naar oost en z naar zuid. */
export function oppervlak(ring: readonly Punt[]): number {
  let som = 0;
  ring.forEach(([x, z], i) => {
    const [u, w] = ring[(i + 1) % ring.length]!;
    som += x * w - u * z;
  });
  return som / 2;
}
