import { klem } from '@/lib/rekenen/getal';

/** Over een dicht poortje: hoe lang het duurt in seconden, en hoeveel meter voor en na het midden het begint en eindigt. */
export const SPRONG = { duur: 1, voor: 1.5, na: 1.1 } as const;
/** Zo hard loopt iemand na de sprong verder. */
export const VERDER_MS = 1.4;

/** In dit deel van de sprong komt iemand op gang, en remt hij weer af. */
const [OP_GANG, REMT] = [0.2, [0.75, 1]] as const;

/** De som van een vloeiende overgang van 0 naar 1 tussen `van` en `tot`. */
function som(van: number, tot: number, t: number): number {
  if (t >= tot) return t - (van + tot) / 2;
  const deel = Math.max(0, (t - van) / (tot - van));
  return (tot - van) * (deel ** 3 - deel ** 4 / 2);
}

/**
 * Hoeveel meter iemand voorbij het midden van het poortje is; negatief is ervoor. `voortgang` loopt gelijkmatig van 0 tot 1
 * in `SPRONG.duur` seconden. `begin` is hoe hard iemand aan komt lopen: vanuit stilstand 0.
 */
export function springOver(voortgang: number, begin = VERDER_MS): number {
  const t = klem(voortgang, 0, 1);
  const deel = (x: number) => [som(0, OP_GANG, x), som(REMT[0], REMT[1], x)] as const;
  const [[op1, af1], [op, af]] = [deel(1), deel(t)];
  const [eerst, dan] = [begin * SPRONG.duur, VERDER_MS * SPRONG.duur];
  const top = (SPRONG.voor + SPRONG.na - eerst * (1 - op1) - dan * af1) / (op1 - af1);
  return eerst * (t - op) + top * (op - af) + dan * af - SPRONG.voor;
}

/** Rijen met eerst het moment in de sprong en dan de getallen die daarbij horen. */
export type Standen = readonly (readonly number[])[];

/** Vloeiend langs alle standen, zonder erlangs te schieten. */
export function leesStand(standen: Standen, kolom: number, t: number): number {
  let i = 0;
  while (i < standen.length - 2 && t > standen[i + 1]![0]!) i++;
  const [a, b] = [standen[i]!, standen[i + 1]!];
  const lang = b[0]! - a[0]!;
  const u = klem((t - a[0]!) / lang, 0, 1);
  const [van, naar] = [a[kolom]!, b[kolom]!];
  const helling = (n: number) => {
    const [voor, hier, na] = [standen[n - 1], standen[n]!, standen[n + 1]];
    if (!voor || !na) return 0;
    const [een, twee] = [(hier[kolom]! - voor[kolom]!) / (hier[0]! - voor[0]!), (na[kolom]! - hier[kolom]!) / (na[0]! - hier[0]!)];
    return een * twee <= 0 ? 0 : (2 * een * twee) / (een + twee);
  };
  const [h1, h2] = [helling(i) * lang, helling(i + 1) * lang];
  return van + u * (h1 + u * (3 * (naar - van) - 2 * h1 - h2 + u * (h1 + h2 - 2 * (naar - van))));
}
