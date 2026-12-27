import type { Romp } from '../treinGeometrie';
import { PIXELS_PER_METER } from '../treinvorm';
import { bouwDubbeldek, dekramen } from './dubbeldek';
import type { Zijkant } from './lees';
import { hangScherm, hangTussenin } from './schermplek';
import { bijzonderhedenVan, type Treinsoort } from './soorten';
import type { Klasse, Omtrek, Treinplan } from './typen';
import { bijToilet, legGang, legToiletvloer, maakToilet } from './toilet';
import { GANG, vulVak } from './vakken';
import { legVrijeVloer } from './vrijevloer';

/** Dikte van de wand tussen buitenkant en bekleding. */
export const WAND_M = 0.07;
const BALG_HALF = 0.5;
/** Ruimte naast de deuropening, voor het windscherm. */
const NAAST_DEUR = 0.16;
const REK = { boven: 1.88, diep: 0.32 };

export function omtrekVan(romp: Romp): Omtrek {
  return {
    // Een verlaagd dek steekt onder de gewone onderkant uit; daar geldt de breedte van de onderkant.
    breedte: (langs, hoogte) => Math.max(0, romp.breedteOp(langs, Math.max(hoogte, romp.vloer(langs) + 0.15)) - WAND_M),
    plafond: (langs) => romp.dak(langs) - 0.3,
  };
}

interface Opzet {
  romp: Romp;
  zijkant: Zijkant;
  soort: Treinsoort;
  beeld: string;
}

const leegPlan = ({ romp, zijkant, soort }: Opzet): Treinplan => ({
  lengte: romp.lengte, ...zijkant, instap: soort.vloer, binnen: [soort.cabine, romp.lengte - soort.cabine], balgen: romp.grenzen,
  verdiept: [], dekken: [], trappen: [], vloeren: [], stoelen: [], klapstoelen: [], tafels: [], prullenbakken: [], palen: [],
  rekken: [], dwarswanden: [], langswanden: [], toiletten: [], schermen: [],
});

function klasseVan(beeld: string) {
  const { eerste } = bijzonderhedenVan(beeld);
  return (langs: number, dek?: 'onder' | 'boven'): Klasse => {
    const px = langs * PIXELS_PER_METER;
    return eerste.some(([van, tot, waar]) => px > van && px < tot && (!waar || waar === dek)) ? 1 : 2;
  };
}

/** Balkon bij een deur: vrije vloer over de hele breedte. */
function balkon(uit: Treinplan, van: number, tot: number, plafond: number) {
  const { instap } = uit;
  uit.dekken.push({ van, tot, links: -1.4, rechts: 1.4, vloer: instap, plafond, soort: 'balkon' });
  uit.vloeren.push({ soort: 'balkon', van: van - 0.02, tot: tot + 0.02, links: -1.2, rechts: 1.2, begin: instap, eind: instap });
}

/** Doorgang tussen twee bakken, met de wanden van de balg. */
function balg(uit: Treinplan, grens: number) {
  const { instap } = uit;
  const [van, tot] = [grens - BALG_HALF, grens + BALG_HALF];
  uit.dekken.push({ van, tot, links: -0.48, rechts: 0.48, vloer: instap, plafond: instap + 2.06, soort: 'doorgang' });
  uit.vloeren.push({ soort: 'doorgang', van: van - 0.2, tot: tot + 0.2, links: -GANG, rechts: GANG, begin: instap, eind: instap });
  for (const opzij of [-0.48, 0.48]) {
    uit.langswanden.push({ van, tot, opzij, onder: [instap, instap], boven: [instap + 2.06, instap + 2.06] });
  }
}

/** Windscherm, paal, prullenbak en scherm op de grens tussen balkon en zitplaatsen. */
function windscherm(uit: Treinplan, langs: number, naarBalkon: 1 | -1, plafond: number) {
  const { instap } = uit;
  // Naast een ruim toilet loopt de gang langs de wand; daar zou een windscherm in de weg staan.
  if (bijToilet(uit, -1, langs, langs, instap)) return;
  uit.dwarswanden.push({ langs, onder: instap, boven: instap + 2, links: -1.4, rechts: 1.4, gat: { half: 0.44, boven: 9 }, glas: true });
  for (const kant of [-1, 1]) uit.palen.push({ langs, opzij: kant * 0.44, hoogte: instap, hoog: plafond - instap });
  uit.prullenbakken.push({ langs: langs + naarBalkon * 0.08, opzij: 1.1, hoogte: instap + 0.45, maat: [0.12, 0.26, 0.42] });
  hangScherm(uit, langs, plafond, naarBalkon === 1 ? -1 : 1);
}

/** Zitplaatsen op balkonhoogte, met het toilet als dat hier hoort. */
function gelijkvloers(opzet: Opzet, uit: Treinplan, omtrek: Omtrek, [van, tot]: [number, number], plafond: number) {
  if (tot - van < 0.3) return;
  const { soort, beeld } = opzet;
  const { instap } = uit;
  uit.dekken.push({ van, tot, links: -1.4, rechts: 1.4, vloer: instap, plafond, soort: 'zit' });
  const { toilet, ruim = false } = bijzonderhedenVan(beeld);
  const plek = toilet
    .map(([a, b]) => ({ van: Math.max(van, a / PIXELS_PER_METER), tot: Math.min(tot, b / PIXELS_PER_METER) }))
    .find((vak) => vak.tot - vak.van > 0.8);
  const wc = plek ? maakToilet(plek, instap, plafond, ruim) : null;
  legGang(uit, van, tot, wc);
  if (wc) legToiletvloer(uit, uit.toiletten.push(wc) - 1);
  hangTussenin(uit, [van, tot], plafond);
  const ramen = uit.ramen.filter((raam) => raam.van > van - 0.05 && raam.tot < tot + 0.05);
  const klasse = klasseVan(beeld);
  vulVak(uit, omtrek, { van: van + 0.06, tot: tot - 0.06, vloer: instap, plafond, ramen, bagage: true, klasse, rek: REK }, soort);
}

/** Eén bak van een treinstel: balkons bij de deuren met daartussen zitplaatsen, op één of twee dekken. */
function bouwBak(opzet: Opzet, uit: Treinplan, omtrek: Omtrek, [begin, eind]: [number, number]) {
  const { soort, beeld } = opzet;
  const plafond = soort.deurtop + 0.05;
  const balkons = uit.deuren.filter((deur) => deur.van > begin && deur.tot < eind)
    .map((deur) => [Math.max(begin, deur.van - NAAST_DEUR), Math.min(eind, deur.tot + NAAST_DEUR)] as const);
  let plek = begin;
  balkons.forEach(([van, tot], i) => {
    const vorige = i > 0;
    const ramen = uit.ramen.filter((raam) => raam.van > plek && raam.tot < van);
    if (soort.dubbeldek && vorige && dekramen(ramen, uit.instap).hoog.length > 2) {
      bouwDubbeldek(uit, omtrek, { van: plek, tot: van, balkon: uit.instap, ramen, klasse: klasseVan(beeld) }, plafond, soort);
    } else {
      gelijkvloers(opzet, uit, omtrek, [plek, van], plafond);
      if (van - plek > 0.3) windscherm(uit, van, 1, plafond);
      if (vorige) windscherm(uit, plek, -1, plafond);
    }
    balkon(uit, van, tot, plafond);
    plek = tot;
  });
  if (eind - plek > 0.3 && balkons.length > 0) windscherm(uit, plek, -1, plafond);
  gelijkvloers(opzet, uit, omtrek, [plek, eind], plafond);
}

/** Maakt uit de tekening en het treintype de complete binnenkant. Alles hierin is nagemaakt, behalve de plek van deuren en ramen. */
export function maakPlan(opzet: Opzet): Treinplan {
  const uit = leegPlan(opzet);
  const omtrek = omtrekVan(opzet.romp);
  const [voor, achter] = uit.binnen;
  const { instap } = uit;
  const grenzen = [voor, ...uit.balgen, achter];
  const kop = (langs: number) => ({ langs, onder: instap, boven: omtrek.plafond(langs) + 0.2, links: -1.4, rechts: 1.4 });
  uit.dwarswanden.push(kop(voor), kop(achter));
  for (let i = 1; i < grenzen.length; i++) {
    const [begin, eind] = [grenzen[i - 1]! + (i > 1 ? BALG_HALF : 0), grenzen[i]! - (i < grenzen.length - 1 ? BALG_HALF : 0)];
    bouwBak(opzet, uit, omtrek, [begin, eind]);
    for (const [langs, bijBalg] of [[begin, i > 1], [eind, i < grenzen.length - 1]] as const) {
      if (bijBalg) uit.dwarswanden.push({ ...kop(langs), gat: { half: 0.48, boven: instap + 2.06 } });
    }
  }
  uit.balgen.forEach((grens) => balg(uit, grens));
  legVrijeVloer(uit, omtrek);
  return uit;
}
