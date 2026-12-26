import { SLOTS, type Gesprek, type Keuze, type Slot } from '@/lib/gesprek';

/** Keurt de inhoud: loopt elk gesprek goed af, en lijken ze niet op elkaar? Alleen voor de tests. */
const BALLON = 140;
const WOORDEN_PER_STUKJE = 3;

const reacties = (keuzes: readonly Keuze[]) => keuzes.flatMap(({ reactie }) => reactie ?? []);

export const eindes = ({ knopen }: Gesprek) => Object.values(knopen).filter(({ keuzes }) => keuzes.length === 0);

export const zinnenVan = ({ knopen }: Gesprek) => Object.values(knopen).flatMap(({ zegt, keuzes }) => [...zegt, ...reacties(keuzes)]);

/** Aantal beurten van de ander tot een einde. Een gesprek dat rondloopt, geeft een fout. */
function beurten({ knopen, id }: Gesprek, kies: (...lengtes: number[]) => number) {
  const vanaf = (naam: string, pad: readonly string[]): number => {
    if (pad.includes(naam)) throw new Error(`${id} loopt rond bij ${naam}`);
    const { keuzes } = knopen[naam]!;
    return 1 + (keuzes.length === 0 ? 0 : kies(...keuzes.map(({ naar }) => vanaf(naar, [...pad, naam]))));
  };
  return vanaf('begin', []);
}
export const kortste = (deel: Gesprek) => beurten(deel, Math.min);
export const langste = (deel: Gesprek) => beurten(deel, Math.max);

const slotsIn = (tekst: string) => [...tekst.matchAll(/\{(\w*)\}/g)].map(([, naam]) => naam as Slot);

function bereikbaar({ knopen }: Gesprek): Set<string> {
  const gezien = new Set(['begin']);
  for (const naam of gezien) knopen[naam]?.keuzes.forEach(({ naar }) => gezien.add(naar));
  return gezien;
}

export function bezwaren(deel: Gesprek): string[] {
  const gezien = bereikbaar(deel);
  const fouten = Object.entries(deel.knopen).flatMap(([naam, { zegt, keuzes, weerzien }]) => {
    const teksten = [...zegt, ...keuzes.map(({ tekst }) => tekst), ...reacties(keuzes), ...(weerzien ? [weerzien] : [])];
    const altijd = (lijst: readonly string[]) => lijst.filter((tekst) => slotsIn(tekst).length === 0).length;
    return [
      !gezien.has(naam) && 'onbereikbaar',
      keuzes.some(({ naar }) => !deel.knopen[naar]) && 'antwoord gaat nergens heen',
      (keuzes.length === 1 || keuzes.length > 4) && 'geen twee tot vier antwoorden',
      altijd(zegt) === 0 && 'zegt niets als gegevens ontbreken',
      keuzes.length > 0 && altijd(keuzes.map(({ tekst }) => tekst)) < 2 && 'te weinig antwoorden als gegevens ontbreken',
      teksten.some((tekst) => tekst.length > BALLON) && 'te lange zin',
      teksten.some((tekst) => slotsIn(tekst).some((slot) => !SLOTS.includes(slot))) && 'onbekend gegeven',
      weerzien?.includes('{') && 'weerzien kan geen gegevens invullen',
    ].flatMap((fout) => (fout ? [`${deel.id}/${naam}: ${fout}`] : []));
  });
  return fouten;
}

function stukjes(deel: Gesprek): Set<string> {
  const uit = new Set<string>();
  for (const { zegt, keuzes } of Object.values(deel.knopen)) {
    const woorden = [...zegt, ...keuzes.map(({ tekst }) => tekst), ...reacties(keuzes)].join(' ').toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
    for (let i = 0; i + WOORDEN_PER_STUKJE <= woorden.length; i++) uit.add(woorden.slice(i, i + WOORDEN_PER_STUKJE).join(' '));
  }
  return uit;
}

/** Deel van de drie-woordstukjes dat twee gesprekken gemeen hebben (Jaccard), meest gelijke paar eerst. */
export function geenVariaties(gesprekken: readonly Gesprek[]) {
  const alles = gesprekken.map((deel) => ({ id: deel.id, delen: stukjes(deel) }));
  const paren = alles.flatMap((a, i) => alles.slice(i + 1).map((b) => {
    const samen = [...a.delen].filter((stukje) => b.delen.has(stukje)).length;
    return { a: a.id, b: b.id, gelijk: samen / (a.delen.size + b.delen.size - samen) };
  }));
  return paren.sort((a, b) => b.gelijk - a.gelijk);
}
