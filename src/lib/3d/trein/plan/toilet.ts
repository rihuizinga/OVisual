import type { Toilet, Treinplan } from './typen';

/** Een ruim toilet is niet langer dan dit; wat overblijft is weer gewoon wand. */
const RUIM_LANG = 2.3;
/** Wand aan de gangkant, voor een gewoon en een ruim toilet. */
const [WAND_GEWOON, WAND_RUIM] = [0.44, -0.3];
/** Vrij te houden naast een ruim toilet, om de gang eromheen te laten lopen. */
export const OM_TOILET = 0.62;
/** Zoveel vloer neemt de pot met het stuk ervoor in. */
const POT = 0.62;
const GANG = 0.36;

export function maakToilet({ van, tot }: { van: number; tot: number }, vloer: number, boven: number, ruim: boolean): Toilet {
  const eind = ruim ? Math.min(tot, van + RUIM_LANG) : tot;
  // Naast de deur blijft ruimte voor de knoppen; daarachter genoeg wand om de deur overheen te schuiven.
  const begin = van + 0.2;
  const breed = Math.min(ruim ? 0.88 : 0.62, (eind - begin) / 2 - 0.02);
  return {
    van, tot: eind, kant: 1, vloer, boven, ruim, wand: ruim ? WAND_RUIM : WAND_GEWOON, deur: { van: begin, tot: begin + breed },
  };
}

/** Is dit stuk wand bezet door een toilet, of door de gang die eromheen loopt? */
export function bijToilet({ toiletten }: Treinplan, kant: 1 | -1, van: number, tot: number, vloer: number): boolean {
  return toiletten.some((wc) => {
    const ruimte = wc.kant === kant ? 0 : OM_TOILET;
    return wc.vloer === vloer && (wc.kant === kant || wc.ruim) && wc.tot + ruimte > van && wc.van - ruimte < tot;
  });
}

/** Gang door een vak met zitplaatsen; bij een ruim toilet eromheen. */
export function legGang(uit: Treinplan, van: number, tot: number, wc: Toilet | null) {
  const hoogte = { begin: uit.instap, eind: uit.instap };
  const gang = (a: number, b: number, links = -GANG, rechts = GANG) =>
    uit.vloeren.push({ soort: 'gang', van: a, tot: b, links, rechts, ...hoogte });
  if (!wc?.ruim) {
    gang(van - 0.2, tot + 0.2);
    return;
  }
  const [voor, achter] = [wc.van - van > OM_TOILET, tot - wc.tot > OM_TOILET];
  const smal = wc.wand - 0.12;
  gang(voor ? wc.van - OM_TOILET + 0.1 : van - 0.2, achter ? wc.tot + OM_TOILET - 0.1 : tot + 0.2, -1.1, smal);
  if (voor) {
    gang(van - 0.2, wc.van - 0.12);
    gang(wc.van - OM_TOILET + 0.1, wc.van - 0.12, -1.1, GANG);
  }
  if (achter) {
    gang(wc.tot + 0.12, tot + 0.2);
    gang(wc.tot + 0.12, wc.tot + OM_TOILET - 0.1, -1.1, GANG);
  }
}

/** Vloer in het toilet, en de drempel onder de deur. */
export function legToiletvloer(uit: Treinplan, nummer: number) {
  const wc = uit.toiletten[nummer]!;
  const hoogte = { begin: wc.vloer, eind: wc.vloer };
  uit.vloeren.push(
    { soort: 'toilet', van: wc.van + 0.14, tot: wc.tot - POT, links: wc.wand + 0.14, rechts: 1.02, ...hoogte },
    {
      soort: 'toiletdeur', toilet: nummer, van: wc.deur.van + 0.08, tot: wc.deur.tot - 0.08, links: wc.wand - 0.55, rechts: wc.wand + 0.6,
      ...hoogte,
    },
  );
}
