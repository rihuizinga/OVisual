import type { Punt } from '../../../../spoor/spoorpad';
import { DEUR_HALF, DEUREN, GEWOON_HALF, type Deur } from '../deuren';
import { maakDeurmaat } from '../maat';

/** Geschat van een foto: een trommel van 3,8 bij 2,5 meter met een zwarte kap erop. */
export const TROMMEL_R = 1.9;
export const TROMMEL_HOOG = 2.5;
export const KAP_M = 0.4;
/** Het midden ligt binnen de gevel, dus de trommel steekt de hal in. */
export const INWAARTS_M = 0.9;
/** Zo ver naast het midden begint het gebogen glas, gezien vanuit de as. */
export const MOND = (56 * Math.PI) / 180;
export const VLEUGELS = 3;
/** Zo begint de naam van de vloer in een draaideur: wie niet door een draaideur kan, slaat die over. */
export const DRAAIDEUR = 'draaideur:';
/** Rond de as komen de vleugels samen; daar loopt niemand. In de looprichting loopt dat stuk spits toe: zo kies je vanzelf een helft. */
export const AS_M = 0.35;
export const PUNT_M = 1.05;
/** Een automatische draaideur neemt je zacht mee, ook als je blijft staan. */
export const DUW_MS = 0.35;

/** Halve breedte van het gat in de gevel. */
export function openingHalf({ soort }: Pick<Deur, 'soort'>): number {
  if (soort === 'draai') return Math.sqrt(TROMMEL_R ** 2 - INWAARTS_M ** 2);
  return soort === 'gewoon' ? GEWOON_HALF : DEUR_HALF;
}

/**
 * Rekent met een hoek rond de as: 0 is recht naar buiten, en hij loopt op in de draairichting. Wie binnenkomt gaat rechts langs de
 * as van 0 naar een halve slag; wie naar buiten gaat doet de andere helft.
 */
export function maakTrommelmaat(deur: Pick<Deur, 'v' | 'u' | 'uit'>) {
  const { op } = maakDeurmaat(deur);
  const [mv, mu] = op(0, -INWAARTS_M);
  const [iv, iu] = op(0, -INWAARTS_M - 1);
  /** Eén meter naar binnen. */
  const binnen: Punt = [iv - mv, iu - mu];
  return {
    midden: [mv, mu] as Punt,
    binnen,
    bij: (hoek: number, straal: number): Punt => op(-Math.sin(hoek) * straal, Math.cos(hoek) * straal - INWAARTS_M),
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

/** Onder een draaideur ligt alleen de eigen vloer, anders loop je over de halvloer de verkeerde helft in. */
export const DRAAIGATEN: Punt[][] = DEUREN.filter(({ soort }) => soort === 'draai')
  .map((deur) => boog(maakTrommelmaat(deur), 0, Math.PI * 2, TROMMEL_R, 24).slice(0, -1));
