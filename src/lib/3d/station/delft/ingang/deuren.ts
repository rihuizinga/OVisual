import type { Punt } from '../../../spoor/spoorpad';
import { maakDeurmaat } from './maat';

export interface Deur {
  id: string;
  /** Zo heet deze kant van het station in de lijst met bestemmingen; leeg als een andere deur daar al voor staat. */
  naam: string;
  v: number;
  u: number;
  /** Kant naar buiten, in graden. */
  uit: number;
  soort: 'draai' | 'gewoon';
  /** Straal van de trommel van een draaideur. */
  straal: number;
  /** Hoogte van de vloer; 0 als er niets staat. */
  y?: number;
}

export const DEUR_HOOG = 2.7;
export const GEWOON_HALF = 0.6;

/** Schuine gevel aan de noordoostkant, met twee zijdeuren van de gang. */
export const SCHUIN: readonly [Punt, Punt] = [[12.3, -60.4], [-0.3, -91.2]];
const LENGTE = Math.hypot(SCHUIN[1][0] - SCHUIN[0][0], SCHUIN[1][1] - SCHUIN[0][1]);
/** Haaks op die gevel naar buiten. */
export const NAAR_BUITEN: Punt = [-(SCHUIN[1][1] - SCHUIN[0][1]) / LENGTE, (SCHUIN[1][0] - SCHUIN[0][0]) / LENGTE];
const SCHUIN_GRADEN = (Math.atan2(NAAR_BUITEN[0], -NAAR_BUITEN[1]) * 180) / Math.PI;

/** Hart van de gang door het stadskantoor: van de hal naar het noorden, over het voetpad van de kaart. */
export const gangHart = (u: number) => -4.4 + 0.0636 * (u + 44.8);
export const GANG_NOORD = -91.2;

/** Waar een zijgang die bij `u` begint de schuine gevel raakt. */
export function bijGevel(u: number): Punt {
  const [v, [a]] = [gangHart(u), SCHUIN];
  const ver = (a[0] - v) * NAAR_BUITEN[0] + (a[1] - u) * NAAR_BUITEN[1];
  return [v + NAAR_BUITEN[0] * ver, u + NAAR_BUITEN[1] * ver];
}
/** Hier takken de zijgangen af. */
export const ZIJGANGEN = [-57.7, -65.2] as const;

/** Aan het Stationsplein een grote trommel van 3,8 meter; waar minder ruimte is een van 3 meter. */
const [GROOT, KLEIN] = [1.9, 1.5];

/** Een draaideur met een gewone deur ernaast, `opzij` meter verderop in dezelfde gevel. */
function paar({ naam, ...draai }: Omit<Deur, 'soort'>, opzij: number): Deur[] {
  const [v, u] = maakDeurmaat(draai).op(opzij, 0);
  return [
    { ...draai, naam, soort: 'draai' },
    { ...draai, naam: '', id: `${draai.id}-gewoon`, v, u, soort: 'gewoon' },
  ];
}

/** Aan het eind van een gang staan de twee deuren samen precies in de breedte. */
function gangdeuren(naam: string, id: string, [v, u]: Punt, uit: number): Deur[] {
  const [mv, mu] = maakDeurmaat({ v, u, uit }).op(-0.85, 0);
  return paar({ naam, id, v: mv, u: mu, uit, straal: KLEIN }, 2.6);
}

/** Per gevel de deuren die buiten met elkaar verbonden zijn: wie niet door een draaideur kan, loopt daar naar de gewone deur. */
export const stoepdeuren = (): Deur[][] => {
  const rijen = DEUREN.filter(({ id, soort }) => soort === 'draai' && !id.startsWith('oost'))
    .map((deur) => [deur, DEUREN.find(({ id }) => id === `${deur.id}-gewoon`)!]);
  return [DEUREN.filter(({ id }) => id.startsWith('oost')), ...rijen];
};

const PLEIN = { naam: 'Hoofdingang Stationsplein', uit: 90, soort: 'draai', straal: GROOT } as const;

/**
 * Ingangen op de plekken waar de voetpaden van de kaart de gevel kruisen. De eerste is waar je begint. Dat de oostkant de
 * hoofdingang is, zegt geen bron met zoveel woorden: we leiden het af uit drie deuren naast elkaar aan het Stationsplein.
 * Dat alle ingangen draaideuren hebben, zegt de eigenaar. De maat van de trommels en de plek van de gewone deur ernaast zijn geschat.
 */
export const DEUREN: readonly Deur[] = [
  { ...PLEIN, id: 'oost-midden', v: 23.15, u: -4.1 },
  { ...PLEIN, id: 'oost-noord', v: 23.2, u: -11.55 },
  { ...PLEIN, id: 'oost-zuid', v: 23.12, u: 4.1 },
  { ...PLEIN, naam: 'Gewone deur Stationsplein', id: 'oost-gewoon', v: 23.18, u: 0, soort: 'gewoon' },
  ...paar({ naam: 'Zuidingang', id: 'zuid-oost', v: 16.5, u: 13.62, uit: 180, straal: GROOT }, 3.2),
  ...paar({ naam: 'Zuidingang', id: 'zuid-west', v: -14.9, u: 13.7, uit: 180, straal: KLEIN }, -3.2),
  ...gangdeuren('Noordingang Stadskantoor', 'noord', [gangHart(GANG_NOORD), GANG_NOORD], 0),
  ...ZIJGANGEN.flatMap((begin, i) => gangdeuren('Zijingang Stadskantoor', `zij-${i + 1}`, bijGevel(begin), SCHUIN_GRADEN)),
];
