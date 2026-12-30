import type { Punt } from '../../../spoor/spoorpad';
import { doorsnede, reeks } from '../../basis/stelsel';
import type { Verf } from '../../basis/vormen';
import type { Trap } from '../../verticaal/trap';
import { rondAf, schuif } from '../noordhal/bocht';

/**
 * De publiekshal van de gemeente, achter de boog in de westwand van de stationshal. De westgevel komt van de kaart. Dat de hal lager
 * ligt, is gemeten: de tramstraat ligt volgens de hoogtekaart ruim een meter onder het stationsplein. De indeling komt van foto's
 * van de eigenaar; alle andere maten, de helling en de richting van de lange hal zijn een aanname.
 *
 * Alles in deze map rekent vanaf de vloer van deze hal. `ZAK` is waar die in het station ligt.
 */
export const ZAK = -1.12;
/** Vloer van de stationshal, gezien vanaf deze vloer. */
export const BORDES = -ZAK;
/** Tot hier komt de glazen gevel, en daarmee de opening in de gevel van het station. */
export const GLAS_HOOG = 4.62;
/** De stenen rand onder het glas. */
export const DORPEL: Verf = { kleur: '#c9c7c0', ruw: 0.6 };
export const MOZAIEK_HOOG = 3;

/** De lijn waar het bordes van de stationshal ophoudt en deze hal begint. */
export const NAAD = { v: -25.4, noord: -13.2, zuid: -4.8 } as const;
export const [NOORD, ZUID] = [-66, 4];
const [BOCHT_V, BOCHT_U] = [-53.2, -9.9];

/** Binnenkant van de glazen gevel. In het echt buigt hij; de kaart heeft er een knik. */
export function glasBij(u: number): number {
  const ver = u - BOCHT_U;
  return BOCHT_V + 0.15 + (ver > 0 ? 0.229 : 0.2353) * Math.hypot(ver, 3);
}
/**
 * Zolang de straat in onze wereld overal even hoog is, ligt die boven deze vloer. Daarom loopt de stoep voor het glas schuin af:
 * zo blijft het glas tot op de vloer. Waar de straat lager ligt, komt er een stenen voet onder het glas. Zie `stoep.ts`.
 */
export const GOOT_M = 1.3;
/** Mozaïekwand met de balies: hij golft mee met het glas. */
const wandBij = (u: number) => glasBij(u) + 10.4 + 0.8 * Math.sin(u * 0.17);

export const GLAS: readonly Punt[] = reeks(NOORD, ZUID, 1.6).map((u) => [glasBij(u), u]);
/** De gevel is twee keer recht: alleen de einden en de knik tellen, zodat balken en stoep per recht stuk uit één deel bestaan. */
export const KNIKKEN = GLAS.map((_, i) => i).filter((i) => {
  const [a, b, c] = [GLAS[i - 1], GLAS[i]!, GLAS[i + 1]];
  return !a || !c || Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 0.01;
});
export const RECHT = KNIKKEN.slice(1).map((tot, i) => [KNIKKEN[i]!, tot] as const);

/** Buitenrand van de aflopende stoep. */
export const GOOT: readonly Punt[] = GLAS.map(([v, u]) => [v - GOOT_M, u]);
const BAAN: readonly Punt[] = reeks(-NOORD - 48.5, -NOORD, 0.7).map((ver): Punt => [wandBij(-ver), -ver]);
/** Net voor de zijwand van de winkel erachter. */
const WAND_NOORD = NAAD.noord + 0.16;
/** Naast de helling, de hoek om en langs de balies. De hal ligt links als je naar het noorden loopt. */
export const NOORDWAND: readonly Punt[] = [
  ...rondAf([[NAAD.v, WAND_NOORD], [wandBij(-15), WAND_NOORD], BAAN[0]!], 2.4).slice(0, -1), ...BAAN,
];
export const ZUIDWAND: readonly Punt[] = rondAf([[NAAD.v, NAAD.zuid], [-30, NAAD.zuid], [-33, ZUID], [glasBij(ZUID), ZUID]], 2.2);
export const KOPWAND: readonly Punt[] = [[wandBij(NOORD), NOORD], [glasBij(NOORD), NOORD]];

/** De vloer van de hal, van wand tot glas. */
export const OMTREK: readonly Punt[] = [...NOORDWAND, ...GLAS, ...ZUIDWAND.toReversed()];

/** Zover gaat de straat open: de hal met de aflopende stoep. */
export const STRAATGAT: readonly Punt[] = [...NOORDWAND, ...GOOT, ...ZUIDWAND.toReversed()];

/** De opening van de balies, in meters langs de baan; de zijkanten lopen schuin. */
export const OPENING = { van: 3.4, tot: 36.2, onder: 0.72, boven: 2.42, schuin: 1.1 } as const;
export const BAANBEGIN = NOORDWAND.length - BAAN.length;
export const BALIELIJN = BAAN;
/** Zo diep is de ruimte achter de balies. */
export const KANTOOR_DIEP = 3.2;
export const naastBaan = (ver: number): Punt[] => schuif(BAAN, () => ver);

/** Zes treden, zeven keer 16 centimeter omlaag. */
export const TRAP: Trap = {
  id: 'trap-gemeente', boven: [NAAD.v, -7.95], onder: [NAAD.v - 2.1, -7.95], yBoven: BORDES, yOnder: 0, breed: 6.3,
  vloerBoven: 'bordes-gemeente', vloerOnder: 'gemeente', trede: { kleur: '#3f3d3a', ruw: 0.5 }, streep: { kleur: '#d9d5ca', ruw: 0.6 },
};
/** Aanname: op de foto loopt er rechts naast de trap iets omlaag. Zo kan een rolstoel naar binnen; 1 op 16, tot aan de wand. */
export const HELLING = { van: NAAD.v, tot: NAAD.v - BORDES * 16, noord: WAND_NOORD, zuid: -11.4 } as const;
export const hellingHoogte = (v: number) =>
  Math.min(BORDES, Math.max(0, (BORDES * (v - HELLING.tot)) / (HELLING.van - HELLING.tot)));

/** Zuilen in een losse rij langs het glas, en één bij de ontvangst. */
export const ZUILEN: readonly Punt[] = [
  [-42.5, -4.2], ...([[-18.5, 4.1], [-26, 3.5], [-34.5, 4.5], [-42, 3.4], [-50.5, 4.4], [-58.5, 3.6]] as const)
    .map(([u, ver]): Punt => [glasBij(u) + ver, u]),
];
export const ZUIL_R = 0.4;
/** De kelk bij de ontvangst staat los tussen de latten; de andere lopen door in het plafond. */
export const kelkstraal = (nummer: number) => (nummer === 0 ? 1.95 : 2.15);

/** Hoogte van het witte plafond: het golft zacht, blijft bij het glas onder de overstek en loopt naar binnen toe omhoog. */
export function plafondhoogte(v: number, u: number): number {
  const deur = Math.min(1, Math.max(0, (v + 35) / 7));
  const binnen = Math.min(1, Math.max(0, (v - glasBij(u) - 1.6) / 3));
  const golf = 0.14 * Math.sin(v * 0.42 + u * 0.19) + 0.1 * Math.cos(u * 0.31);
  return 4.36 + golf + 0.45 * binnen * binnen * (3 - 2 * binnen) + 0.1 * deur * deur * (3 - 2 * deur);
}

/** Boven nul hangen er latten in plaats van glad plafond: langs het glas en in een ronde opening bij de ontvangst. */
export function openPlafond(v: number, u: number): number {
  const strook = 2.1 + 0.35 * Math.sin(u * 0.23) - (v - glasBij(u));
  const rond = (1 - Math.hypot((v + 42.5) / 6.2, (u + 4.2) / 4.6)) * 4.6;
  return Math.min(Math.max(strook, rond), ...ZUILEN.map(([zv, zu], i) => Math.hypot(v - zv, u - zu) - (i ? 2.75 : kelkstraal(0) - 0.05)));
}

/** Links en rechts van de hal op deze plek; buiten de hal is het null. */
export const breedteBij = (u: number) => doorsnede(OMTREK, u);

/** De hoeken waar de opening in de westgevel begint en eindigt. */
export const GEVELGAT: readonly [Punt, Punt] = [[-40, NOORD], [-50, ZUID]];

/** Snijdt de hal uit het dichte kantoor: er blijft een deel ten zuiden en een deel ten noorden van over. */
export function openKantoor([west, ...rest]: readonly (readonly Punt[])[]): (readonly Punt[])[] {
  const [a, b, c, , ...noord] = west!;
  return [
    [a!, b!, c!, ...ZUIDWAND.toReversed()],
    [[-27.2, NAAD.noord], [-37, NAAD.noord], ...naastBaan(-KANTOOR_DIEP - 0.3).slice(6), ...KOPWAND, ...noord],
    ...rest,
  ];
}
