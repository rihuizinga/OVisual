import type { Bedienbaar, Navigatie, Plaats, Stand } from '../typen';

/** Zo ver buiten je bereik bieden we iets al aan; je loopt er dan zelf even naartoe. */
const RUIMER_M = 1.2;
/** Twee poortjes naast elkaar hebben hun lezers even ver weg; dan telt voor welk van de twee je staat. */
const NAAST_PLEK = 0.5;
/** Wat achter je ligt, telt als zoveel meter verder weg. */
const ACHTER_M = 0.8;
/** Iets waar nu niets mee kan, komt pas als er verder niets is. */
const KAN_NIET_M = 1.5;
/** Pas bij zoveel verschil wisselt de knop naar iets anders, zodat hij niet heen en weer springt. */
const VASTHOUDEND_M = 0.35;
const VERDIEPING_M = 2.4;
const [ER_BIJ_M, OPZIJ_M, LIJST_M] = [0.35, 0.22, 7];
/** Wat nu belangrijk is, zoals de kassa als je iets wilt betalen, krijgt voorrang en zie je van verder in de lijst. */
const [VOORRANG_M, EERST_M] = [0.8, 25];
/** Een open deur van de bus gaat voor alles, ook voor een stoel naast je. */
const ALTIJD_M = 50;
const LANGSTE_LIJST = 40;

/** Zo ver reik je naar iets dat los staat, en in zulke stapjes kijken we of er niets tussen zit. */
const [REIK_M, STAPJE_M, SMAL_M] = [1.7, 0.1, 0.05];

export const plat = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);
const zelfdeVerdieping = (ik: Plaats, { y }: Plaats) => y > ik.y - 0.5 && y < ik.y + VERDIEPING_M;
const kan = (ding: Bedienbaar) => ding.handelingen().length > 0;

/** Sta je op de plek waar dit ding om vraagt? */
export function staErbij(ding: Bedienbaar, ik: Plaats): boolean {
  const sta = ding.sta?.();
  return sta ? plat(ik, sta) <= ER_BIJ_M : plat(ik, ding.plek()) <= ding.bereik;
}

/** Kom je in een rechte lijn tot bij deze plek, zonder muur, water of iets anders ertussen? */
function vrijeLijn(ik: Plaats, naar: Plaats, navigatie: Navigatie): boolean {
  const stappen = Math.floor(plat(ik, naar) / STAPJE_M);
  const [dx, dz] = [(naar.x - ik.x) / (stappen || 1), (naar.z - ik.z) / (stappen || 1)];
  let hier = ik;
  for (let i = 1; i < stappen; i++) {
    hier = navigatie.stap(hier, dx, dz, SMAL_M);
    if (plat(hier, { x: ik.x + dx * i, y: ik.y, z: ik.z + dz * i }) > SMAL_M) return false;
  }
  return true;
}

/** Kun je er nu meteen bij, zonder eerst te lopen? */
export function kanErbij(ding: Bedienbaar, ik: Plaats, navigatie: Navigatie): boolean {
  if (staErbij(ding, ik)) return true;
  const plek = ding.plek();
  return Boolean(ding.vanElkeKant?.()) && plat(ik, plek) <= REIK_M && vrijeLijn(ik, plek, navigatie);
}

/** Zo werkt niets door een muur heen: er moet een rechte weg naartoe zijn. */
export function rechtErheen(ding: Bedienbaar, ik: Plaats, navigatie: Navigatie): boolean {
  const sta = ding.sta?.();
  if (!sta || kanErbij(ding, ik, navigatie)) return true;
  return plat(navigatie.stap(ik, sta.x - ik.x, sta.z - ik.z), sta) <= ER_BIJ_M;
}

/** Het ding dat je nu het liefst zou gebruiken: dichtbij en voor je neus. */
export function kiesDing(dingen: readonly Bedienbaar[], ik: Stand, navigatie: Navigatie, vorige: string | null): Bedienbaar | null {
  const kandidaten = dingen.flatMap((ding) => {
    const plek = ding.plek();
    const ver = plat(ik, plek);
    const aanbod = ding.id === 'piano' ? 6 : ding.samen === 'mens' ? 4 : 0;
    if (ver > Math.max(aanbod, ding.bereik + RUIMER_M) || !zelfdeVerdieping(ik, plek)) return [];
    if (!ding.sta && ver > ding.bereik) return [];
    const nuKan = kan(ding);
    if (!nuKan && !ding.reden?.()) return [];
    const voor = Math.cos(Math.atan2(plek.x - ik.x, ik.z - plek.z) - ik.hoek);
    const sta = ding.sta?.();
    const naast = sta ? plat(ik, sta) * NAAST_PLEK : 0;
    const voorrang = (ding.eerst?.() ? VOORRANG_M : 0) + (ding.altijd ? ALTIJD_M : 0);
    const score = ver + naast + (1 - voor) * ACHTER_M + (nuKan ? 0 : KAN_NIET_M) - voorrang
      - (ding.id === vorige ? VASTHOUDEND_M : 0);
    return [{ ding, score }];
  });
  return kandidaten.sort((a, b) => a.score - b.score).find(({ ding }) => rechtErheen(ding, ik, navigatie))?.ding ?? null;
}

/** Alles om je heen waar je iets mee kunt: eerst wat nu belangrijk is, dan van dichtbij naar ver, en elke naam één keer. */
export function dingenRondom(dingen: readonly Bedienbaar[], ik: Plaats, behalve: string | null): Bedienbaar[] {
  // Heeft het poortje voor je al een knop, dan leidt een stip bij het poortje ernaast alleen maar af.
  const namen = new Set(dingen.filter(({ id }) => id === behalve).map(({ naam }) => naam));
  return dingen
    .map((ding) => ({ ding, ver: plat(ik, ding.plek()), eerst: ding.eerst?.() ?? false }))
    .filter(({ ding, ver, eerst }) => ding.id !== behalve && ver < (ding.sta ? (eerst ? EERST_M : LIJST_M) : ding.bereik))
    .filter(({ ding }) => zelfdeVerdieping(ik, ding.plek()))
    .sort((a, b) => Number(b.eerst) - Number(a.eerst) || a.ver - b.ver)
    .filter(({ ding }) => !namen.has(ding.naam) && kan(ding) && Boolean(namen.add(ding.naam)))
    .slice(0, LANGSTE_LIJST)
    .map(({ ding }) => ding);
}

/** Waar je tikte: vanaf de camera in een richting, tot waar je de vloer raakt. */
export interface Kijklijn {
  oog: Plaats;
  richting: Plaats;
  tot: number;
  /** Zit er geen muur tussen de camera en deze plek? */
  zichtbaar: (plek: Plaats) => boolean;
}

/** Het ding waar je op tikte: vlak langs de kijklijn, en dichterbij dan `tot`, waar die lijn de vloer raakt. */
export function getikt(dingen: readonly Bedienbaar[], ik: Plaats, { oog, richting, tot, zichtbaar }: Kijklijn): Bedienbaar | null {
  let beste: { ding: Bedienbaar; naast: number } | null = null;
  for (const ding of dingen) {
    const plek = ding.plek();
    // Alleen op een expliciete tik verder kijken. Zonder loopdoel mag de actie niet op afstand afgaan.
    if (!zelfdeVerdieping(ik, plek) || (!ding.sta && plat(ik, plek) > ding.bereik)) continue;
    const [dx, dy, dz] = [plek.x - oog.x, plek.y - oog.y, plek.z - oog.z];
    const mens = ding.samen === 'mens';
    const piano = ding.id === 'piano';
    const langs = dx * richting.x + dy * richting.y + dz * richting.z;
    if (langs <= 0 || langs > tot) continue;
    // Hoofd, romp en benen delen één raakvlak. Een piano is breder dan een stip.
    const voet = mens ? 1.1 : piano ? .45 : 0;
    const boven = mens ? .35 : piano ? .45 : 0;
    const vlak = richting.x ** 2 + richting.z ** 2;
    const t = vlak > 1e-6 ? (dx * richting.x + dz * richting.z) / vlak : langs;
    const hoogte = Math.max(-voet, Math.min(boven, t * richting.y - dy));
    const op = langs + hoogte * richting.y;
    const naast = Math.sqrt(Math.max(0, dx * dx + (dy + hoogte) ** 2 + dz * dz - op * op));
    const marge = Math.max(piano ? .78 : mens ? .35 : OPZIJ_M, Math.min(.85, op * .014));
    const score = naast / op;
    if (op <= 0 || op > tot || naast >= marge || score >= (beste?.naast ?? Infinity) || !zichtbaar(plek)) continue;
    if (kan(ding) || ding.reden?.()) beste = { ding, naast: score };
  }
  return beste?.ding ?? null;
}
