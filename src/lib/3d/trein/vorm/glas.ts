import { randpunten } from '../plan/ramen';
import type { Omtrek, Raam, Treinplan } from '../plan/typen';
import type { Romp } from '../treinGeometrie';
import type { Front } from '../treinvorm';
import { kleur, type Bouwer, type Kleur } from './bouwer';

const RUIT: Kleur = [0.05, 0.075, 0.085, 0.3];
const SCHERM: Kleur = [0.45, 0.55, 0.58, 0.13];
const VOORRUIT: Kleur = [0.01, 0.014, 0.018, 0.97];
const LIJST = kleur('#23282e');
/** Zo ver steekt het rubber buiten de wand; anders kijk je er schuin achterlangs naar binnen. */
const LIP = 0.004;
const DREMPEL = kleur('#8b9096');

/** Ruit die de ronding van de wand volgt. */
function ruit(uit: Bouwer, romp: Romp, { van, tot, onder, boven }: Raam, kant: number, diep: number) {
  const rijen = 3;
  for (let r = 0; r < rijen; r++) {
    const [laag, hoog] = [onder + ((boven - onder) * r) / rijen, onder + ((boven - onder) * (r + 1)) / rijen];
    const bij = (langs: number, h: number) => [langs, h, kant * (romp.breedteOp(langs, h) - diep)] as const;
    uit.vlak(bij(van, laag), bij(tot, laag), bij(tot, hoog), bij(van, hoog), RUIT);
  }
}

/** Alle ruiten: ramen, deurruiten, windschermen en de voorruiten van de cabine. */
export function bouwGlas(uit: Bouwer, romp: Romp, omtrek: Omtrek, plan: Treinplan, front: Front) {
  for (const kant of [-1, 1]) {
    for (const raam of plan.ramen) ruit(uit, romp, raam, kant, 0.035);
    for (const [nummer, deur] of plan.deuren.entries()) {
      const breed = (deur.tot - deur.van) / deur.bladen;
      for (let blad = 0; blad < deur.bladen; blad++) {
        uit.beweeg = [(blad === 0 ? -1 : 1) * breed * 0.97, kant * 0.085, uit.bijDeur(nummer, kant)];
        const van = deur.van + blad * breed;
        const inBlad = deur.ruiten.filter((een) => een.van >= van - 0.05 && een.tot <= van + breed + 0.05);
        for (const { van: a, tot: b, onder, boven } of inBlad) {
          ruit(uit, romp, { van: a - 0.02, tot: b + 0.02, onder: onder - 0.02, boven: boven + 0.02 }, kant, 0.03);
        }
      }
      uit.beweeg = [0, 0, 0];
    }
  }
  for (const wand of plan.dwarswanden.filter(({ glas }) => glas)) {
    for (const kant of [-1, 1]) {
      const breed = Math.min(omtrek.breedte(wand.langs, wand.onder + 0.5), omtrek.breedte(wand.langs, wand.boven));
      const [a, b] = [kant * (wand.gat?.half ?? 0), kant * breed];
      uit.vlak([wand.langs, wand.onder, a], [wand.langs, wand.onder, b], [wand.langs, wand.boven, b], [wand.langs, wand.boven, a], SCHERM);
    }
  }
  for (const { van, tot, opzij, onder, boven } of plan.langswanden.filter(({ glas }) => glas)) {
    uit.vlak([van, onder[0], opzij], [tot, onder[1], opzij], [tot, boven[1], opzij], [van, boven[0], opzij], SCHERM);
  }
  const breed = front.ruitBreedte * 1.42;
  for (const achter of [false, true]) {
    uit.neemOver(romp.frontvlak((langs, opzij, hoogte) => [langs, hoogte, opzij], 0, achter, -breed, breed, ...front.ruit), VOORRUIT);
  }
}

/** Dagkanten: de dikte van de wand rond elk raam en elke deur, en de metalen drempel. */
export function bouwDagkanten(uit: Bouwer, romp: Romp, omtrek: Omtrek, plan: Treinplan) {
  /** Rubberen dagkant rondom een raam, met ronde hoeken; en de dwarsregel onder een klapraampje. */
  const ring = (raam: Raam, kant: number) => {
    const punten = randpunten(raam, 0.004);
    punten.forEach(([x0, y0], i) => {
      const [x1, y1] = punten[(i + 1) % punten.length]!;
      const buiten = (langs: number, h: number) => [langs, h, kant * (romp.breedteOp(langs, h) + LIP)] as const;
      const binnen = (langs: number, h: number) => [langs, h, kant * (omtrek.breedte(langs, h) - 0.004)] as const;
      uit.vlak(buiten(x0, y0), buiten(x1, y1), binnen(x1, y1), binnen(x0, y0), LIJST);
    });
    if (raam.regel === undefined) return;
    const langs = (raam.van + raam.tot) / 2;
    uit.doos([langs, raam.regel, kant * (romp.breedteOp(langs, raam.regel) - 0.035)], [raam.tot - raam.van - 0.01, 0.05, 0.05], LIJST);
  };
  const kader = (gat: Raam, kant: number) => {
    // Net achter de rand van de wand, zodat er geen kier overblijft.
    const [van, tot, onder, boven] = [gat.van - 0.004, gat.tot + 0.004, gat.onder, gat.boven + 0.004];
    const buiten = (langs: number, h: number) => [langs, h, kant * (romp.breedteOp(langs, h) + LIP)] as const;
    const binnen = (langs: number, h: number) => [langs, h, kant * (omtrek.breedte(langs, h) - 0.004)] as const;
    const rijen = boven - onder > 1.2 ? 4 : 1;
    uit.vlak(buiten(van, boven), buiten(tot, boven), binnen(tot, boven), binnen(van, boven), LIJST);
    for (let r = 0; r < rijen; r++) {
      const [laag, hoog] = [onder + ((boven - onder) * r) / rijen, onder + ((boven - onder) * (r + 1)) / rijen];
      for (const langs of [van, tot]) uit.vlak(buiten(langs, laag), binnen(langs, laag), binnen(langs, hoog), buiten(langs, hoog), LIJST);
    }
  };
  for (const kant of [-1, 1]) {
    for (const raam of plan.ramen) ring(raam, kant);
    for (const deur of plan.deuren) {
      kader(deur, kant);
      const midden = (deur.van + deur.tot) / 2;
      uit.doos([midden, deur.onder - 0.012, kant * 1.355], [deur.tot - deur.van, 0.12, 0.03], DREMPEL);
    }
  }
}
