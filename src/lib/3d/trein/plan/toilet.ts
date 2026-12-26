import type { Toilet, Treinplan } from './typen';

/** Een ruim toilet is niet langer dan dit; wat overblijft is weer gewoon wand. */
const RUIM_LANG = 2.3;
/** Wand aan de gangkant, voor een gewoon en een ruim toilet. */
const [WAND_GEWOON, WAND_RUIM] = [0.44, -0.3];
/** Vrij te houden naast een ruim toilet, om de gang eromheen te laten lopen. */
export const OM_TOILET = 0.62;
/** Zoveel vloer neemt de pot met het stuk ervoor in; in een kort toilet zit je er vlak voor. */
const [POT, POT_KORT] = [0.62, 0.4];
/** Smaller schuiven kan niet: dan pas je er niet door. Er is dan te weinig wand, en krijgt het toilet een vouwdeur. */
const MIN_SCHUIF = 0.65;
/** Breedte van een gewone toiletdeur, en de dikte van een opengevouwen deur. */
const [GEWOON, PAKKET] = [0.68, 0.1];
/** Rand van het kozijn waar je niet loopt. */
const KOZIJN = 0.025;
const STROOK = 0.14;
const GANG = 0.36;
/** Tot hier loop je langs de buitenwand als de gang om een ruim toilet heen gaat. */
const RAND_OM = 1.16;

export function maakToilet({ van, tot }: { van: number; tot: number }, vloer: number, boven: number, ruim: boolean): Toilet {
  const eind = ruim ? Math.min(tot, van + RUIM_LANG) : tot;
  // Naast de deur blijft ruimte voor de knoppen; daarachter genoeg wand om de deur overheen te schuiven.
  const begin = van + 0.2;
  const schuif = Math.min(ruim ? 0.88 : GEWOON, (eind - begin) / 2 - 0.02);
  const vouwt = schuif < MIN_SCHUIF;
  const breed = vouwt ? Math.min(GEWOON + PAKKET, eind - begin - 0.02) : schuif;
  return {
    van, tot: eind, kant: 1, vloer, boven, ruim, wand: ruim ? WAND_RUIM : WAND_GEWOON, deur: { van: begin, tot: begin + breed, vouwt },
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
  gang(voor ? wc.van - OM_TOILET + 0.1 : van - 0.2, achter ? wc.tot + OM_TOILET - 0.1 : tot + 0.2, -RAND_OM, smal);
  if (voor) {
    gang(van - 0.2, wc.van - 0.12);
    gang(wc.van - OM_TOILET + 0.1, wc.van - 0.12, -RAND_OM, GANG);
  }
  if (achter) {
    gang(wc.tot + 0.12, tot + 0.2);
    gang(wc.tot + 0.12, wc.tot + OM_TOILET - 0.1, -RAND_OM, GANG);
  }
}

/**
 * Vloer in het toilet, en de drempel onder de deur. Midden voor en achter de deur ligt een smal strookje: daar loopt een route recht
 * door de opening, en niet schuin tegen het kozijn.
 */
export function legToiletvloer(uit: Treinplan, nummer: number) {
  const { van, tot, vloer, wand, deur } = uit.toiletten[nummer]!;
  const hoogte = { begin: vloer, eind: vloer };
  const pot = tot - van < 1.2 ? POT_KORT : POT;
  const opening = { van: deur.van + KOZIJN, tot: deur.tot - (deur.vouwt ? PAKKET : KOZIJN) };
  const midden = (opening.van + opening.tot) / 2;
  const strook = { soort: 'toiletdeur', toilet: nummer, van: midden - STROOK / 2, tot: midden + STROOK / 2, ...hoogte } as const;
  uit.vloeren.push(
    { ...strook, links: wand - 0.55, rechts: wand - 0.08 },
    { ...strook, links: wand + 0.12, rechts: wand + 0.55 },
    { soort: 'toilet', van: van + 0.14, tot: tot - pot, links: wand + 0.14, rechts: 1.02, ...hoogte },
    { ...strook, ...opening, links: wand - 0.55, rechts: wand + 0.6 },
  );
}

/** Ruim manshoog: over een toiletwand stap je niet. */
const [WAND_DIK, WAND_HOOG] = [0.05, 2];

/** Wanden van de toiletten als hindernissen, met een gat voor de deur. */
export function toiletwanden({ toiletten }: Pick<Treinplan, 'toiletten'>) {
  return toiletten.flatMap(({ van, tot, wand, vloer, deur }) => {
    const hoogte = vloer + WAND_HOOG / 2;
    const dwars = (langs: number) => ({ langs, opzij: (wand + 1.4) / 2, hoogte, maat: [WAND_DIK, 1.4 - wand, WAND_HOOG] as const });
    const lang = (a: number, b: number) => ({ langs: (a + b) / 2, opzij: wand, hoogte, maat: [b - a, WAND_DIK, WAND_HOOG] as const });
    return [dwars(van), dwars(tot), lang(van, deur.van), lang(deur.tot, tot)];
  });
}
