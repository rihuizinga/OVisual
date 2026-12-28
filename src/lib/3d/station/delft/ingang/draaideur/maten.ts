import type { Punt } from '../../../../spoor/spoorpad';
import { DEUREN, GEWOON_HALF, type Deur } from '../deuren';
import { maakDeurmaat } from '../maat';

/** Geschat van een foto: een trommel van 2,5 meter hoog met een zwarte kap erop. */
export const TROMMEL_HOOG = 2.5;
export const KAP_M = 0.4;
/** Het midden ligt binnen de gevel, dus de trommel steekt de hal in. Als deel van de straal. */
const INWAARTS = 0.47;
/** Zo ver naast het midden begint het gebogen glas, gezien vanuit de as. */
export const MOND = (56 * Math.PI) / 180;
export const VLEUGELS = 3;
/** Zo begint de naam van de vloer in een draaideur: wie niet door een draaideur kan, slaat die over. */
export const DRAAIDEUR = 'draaideur:';
/** Rond de as komen de vleugels samen; daar loopt niemand. In de looprichting loopt dat stuk spits toe: zo kies je vanzelf een helft. */
export const AS_M = 0.35;
export const PUNT = 0.55;
/** Een automatische draaideur neemt je zacht mee, ook als je blijft staan. */
export const DUW_MS = 0.35;

/** Halve breedte van het gat in de gevel. */
export const openingHalf = ({ soort, straal }: Pick<Deur, 'soort' | 'straal'>): number =>
  (soort === 'draai' ? straal * Math.sqrt(1 - INWAARTS ** 2) : GEWOON_HALF);

/**
 * Rekent met een hoek rond de as: 0 is recht naar buiten, en hij loopt op in de draairichting. Wie binnenkomt gaat rechts langs de
 * as van 0 naar een halve slag; wie naar buiten gaat doet de andere helft.
 */
export function maakTrommelmaat(deur: Pick<Deur, 'v' | 'u' | 'uit' | 'straal' | 'y'>) {
  const inwaarts = deur.straal * INWAARTS;
  const { op } = maakDeurmaat(deur);
  const [mv, mu] = op(0, -inwaarts);
  const [iv, iu] = op(0, -inwaarts - 1);
  /** Eén meter naar binnen. */
  const binnen: Punt = [iv - mv, iu - mu];
  return {
    /** Straal van de trommel. */
    r: deur.straal,
    /** Hoogte van de vloer. */
    y: deur.y ?? 0,
    midden: [mv, mu] as Punt,
    binnen,
    bij: (hoek: number, straal: number): Punt => op(-Math.sin(hoek) * straal, Math.cos(hoek) * straal - inwaarts),
    /** Hoek en afstand van een plek tot de as. */
    van(v: number, u: number) {
      const [dv, du] = [v - mv, u - mu];
      const naarBuiten = -(dv * binnen[0] + du * binnen[1]);
      const opzij = -dv * binnen[1] + du * binnen[0];
      return { hoek: Math.atan2(opzij, naarBuiten), straal: Math.hypot(dv, du) };
    },
  };
}

export type Trommelmaat = ReturnType<typeof maakTrommelmaat>;

/** Punten op een boog, in gelijke stukken. */
export const boog = ({ bij }: Trommelmaat, van: number, tot: number, straal: number, delen: number): Punt[] =>
  Array.from({ length: delen + 1 }, (_, i) => bij(van + ((tot - van) * i) / delen, straal));

/** Bij de twee monden loopt de vloer zo ver door, dat ook wie stilstaat voorbij de vleugels wordt gebracht. */
const DOOR_M = 0.45;
const MOND_VRIJ = MOND - 0.15;

/** Rand van de vloer in de trommel, in gelijke stukken. */
export function vloerrand(maat: Trommelmaat, van: number, tot: number, delen: number): Punt[] {
  return Array.from({ length: delen + 1 }, (_, i) => {
    const hoek = van + ((tot - van) * i) / delen;
    const totMond = Math.asin(Math.abs(Math.sin(hoek)));
    return maat.bij(hoek, maat.r + DOOR_M * Math.max(0, 1 - (totMond / MOND_VRIJ) ** 2));
  });
}

/** Rechts langs de as naar binnen, en aan de andere kant naar buiten. De navigatie leest de richting per helft, dus het blijven er twee. */
export const VAKKEN = (['in', 'uit'] as const).map((naam, i) => ({ naam, kant: 1 - 2 * i, van: i * Math.PI, tot: (i + 1) * Math.PI }));

/** Onder een draaideur ligt alleen de eigen vloer, anders loop je over de halvloer de verkeerde helft in. */
const draaigat = (maat: Trommelmaat) => VAKKEN.flatMap(({ van, tot }) => vloerrand(maat, van, tot, 18).slice(0, -1));
export const draaigatVan = (deur: Deur) => draaigat(maakTrommelmaat(deur));
export const DRAAIGATEN: Punt[][] = DEUREN.filter(({ soort }) => soort === 'draai').map(draaigatVan);
