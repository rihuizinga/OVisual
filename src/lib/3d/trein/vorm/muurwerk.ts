import type { Omtrek, Raam, Treinplan } from '../plan/typen';
import { VLOER } from './binnen';
import { kleur, type Bouwer } from './bouwer';

const LIJST = kleur('#4b5157');
const HAAK = kleur('#c4c9ce');
const SCHADUW = kleur('#1d1e20');

/** Donkere lijst om een raam, op de bekleding. */
function raamlijst(uit: Bouwer, omtrek: Omtrek, { van, tot, onder, boven }: Raam, kant: number) {
  const bij = (langs: number, h: number) => [langs, h, kant * (omtrek.breedte(langs, h) - 0.012)] as const;
  const breed = 0.045;
  const strook = (a: number, b: number, laag: number, hoog: number) =>
    uit.vlak(bij(a, laag), bij(b, laag), bij(b, hoog), bij(a, hoog), LIJST);
  strook(van - breed, tot + breed, boven, boven + breed);
  strook(van - breed, tot + breed, onder - breed, onder);
  const half = (onder + boven) / 2;
  for (const [laag, hoog] of [[onder, half], [half, boven]] as const) {
    strook(van - breed, van, laag, hoog);
    strook(tot, tot + breed, laag, hoog);
  }
}

/** Zachte schaduw onder een stoel, die uitloopt in de kleur van de vloer. */
function stoelschaduw(uit: Bouwer, langs: number, opzij: number, vloer: number) {
  const y = vloer + 0.006;
  const [l, b, rand] = [0.2, 0.15, 0.13];
  const hoek = (i: number, extra: number) => {
    const [sl, sb] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]! as [number, number];
    return [langs + sl * (l + extra), y, opzij + sb * (b + extra * 0.55)] as const;
  };
  uit.vlak(hoek(0, 0), hoek(1, 0), hoek(2, 0), hoek(3, 0), SCHADUW);
  for (let i = 0; i < 4; i++) uit.vlak(hoek(i, 0), hoek(i + 1, 0), hoek(i + 1, rand), hoek(i, rand), SCHADUW, VLOER);
}

/** Wat de wanden en vloeren hun leven geeft: raamlijsten, kapstokhaakjes en schaduw onder de stoelen. */
export function bouwMuurwerk(uit: Bouwer, omtrek: Omtrek, plan: Treinplan) {
  for (const kant of [-1, 1] as const) {
    const ramen = plan.ramen.filter(({ van, tot }) => !plan.toiletten.some((wc) => wc.kant === kant && wc.van < tot && wc.tot > van));
    for (const raam of ramen) {
      raamlijst(uit, omtrek, raam, kant);
      const hoogte = raam.boven - 0.06;
      // Midden tussen twee lijsten; staan de ramen te dicht op elkaar, dan past er geen haakje.
      const tussen = plan.ramen.filter(({ van, onder, boven }) => van > raam.tot && onder < hoogte && boven > hoogte - 0.1);
      const ruimte = Math.min(0.26, ...tussen.map(({ van }) => van - raam.tot));
      if (ruimte < 0.15) continue;
      const langs = raam.tot + ruimte / 2;
      const wand = omtrek.breedte(langs, hoogte);
      uit.doos([langs, hoogte, kant * (wand - 0.02)], [0.03, 0.025, 0.05], HAAK);
      uit.doos([langs, hoogte - 0.02, kant * (wand - 0.045)], [0.018, 0.04, 0.018], HAAK);
    }
  }
  for (const { langs, opzij, hoogte } of plan.stoelen) stoelschaduw(uit, langs, opzij, hoogte);
}
