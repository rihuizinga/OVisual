import { randpunten } from '../plan/ramen';
import type { Omtrek, Raam, Treinplan } from '../plan/typen';
import { VLOER } from './binnen';
import { kleur, type Bouwer } from './bouwer';

const LIJST = kleur('#8b8f90');
const RUBBER = kleur('#1f2225');
const HAAK = kleur('#c4c9ce');
const SCHADUW = kleur('#313230');

/** Lijst om een raam: een ronde rubberen rand, met een lichte sierrand eromheen die iets naar voren komt. */
function raamlijst(uit: Bouwer, omtrek: Omtrek, raam: Raam, kant: number) {
  const ringen = [[-0.002, -0.03], [-0.001, 0.014], [0.02, 0.016], [0.045, 0.016], [0.06, 0.002]] as const;
  const tinten = [RUBBER, RUBBER, LIJST, LIJST];
  const punten = ringen.map(([extra, diep]) =>
    randpunten(raam, extra, 6).map(([langs, h]) => [langs, h, kant * (omtrek.breedte(langs, h) - diep)] as const));
  for (let r = 1; r < punten.length; r++) {
    const [a, b] = [punten[r - 1]!, punten[r]!];
    a.forEach((punt, i) => {
      const n = (i + 1) % a.length;
      uit.vlak(punt, a[n]!, b[n]!, b[i]!, tinten[r - 1]!);
    });
  }
}

/** Zachte schaduw onder een stoel, die uitloopt in de kleur van de vloer. */
function stoelschaduw(uit: Bouwer, langs: number, opzij: number, vloer: number) {
  const y = vloer + 0.006;
  const [l, b, rand] = [0.14, 0.1, 0.2];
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
