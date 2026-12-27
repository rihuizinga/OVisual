import { expect, test } from 'vitest';
import { maakToeval } from '@/lib/rekenen/toeval';
import { maakNavigatie } from '../navigatie';
import { maakLoopdeel, TREINSTELSEL } from './loopvlakken';
import { bakBij } from './plan/bakken';
import { omtrekVan } from './plan/maakPlan';
import { PROEFTREINEN, proefdeel } from './plan/proeftrein';
import { toiletwanden } from './plan/toilet';
import type { Blok, Omtrek, Treinplan } from './plan/typen';

/** Zo dicht voor je moet iets te zien zijn als je niet verder kunt, gemeten vanaf je lijf van 0,2 meter. */
const [ZICHTBAAR_M, LIJF_M] = [0.35, 0.2];
const [TOCHTEN, STAP_M, STIL_M] = [250, 0.12, 0.004];

type Doos = [van: number, tot: number, links: number, rechts: number, onder: number, boven: number];

type Ding = Omit<Blok, 'maat'> & { maat: readonly [number, number, number] };

const doosVan = ({ langs, opzij, hoogte, maat: [lang, breed, hoog] }: Ding): Doos =>
  [langs - lang / 2, langs + lang / 2, opzij - breed / 2, opzij + breed / 2, hoogte - hoog / 2, hoogte + hoog / 2];

/** Alles wat getekend is en waar je tegenaan kunt lopen. */
function zichtbaar(plan: Treinplan): Doos[] {
  return [
    ...[...plan.stoelen, ...plan.klapstoelen].map(({ langs, opzij, hoogte }) =>
      doosVan({ langs, opzij, hoogte: hoogte + 0.6, maat: [0.6, 0.45, 1.2] })),
    ...[...plan.tafels, ...plan.tafels.map((tafel) => bakBij(tafel, plan)), ...plan.prullenbakken, ...toiletwanden(plan)].map(doosVan),
    ...plan.palen.map(({ langs, opzij, hoogte, hoog }) => doosVan({ langs, opzij, hoogte: hoogte + hoog / 2, maat: [0.04, 0.04, hoog] })),
    ...plan.dwarswanden.flatMap(({ langs, onder, boven, links, rechts, gat }): Doos[] =>
      (gat ? [[links, -gat.half], [gat.half, rechts]] as const : [[links, rechts]] as const)
        .map(([a, b]): Doos => [langs - 0.03, langs + 0.03, a, b, onder, boven])),
    ...plan.langswanden.map(({ van, tot, opzij, onder, boven }): Doos =>
      [van, tot, opzij, opzij, Math.min(...onder), Math.max(...boven)]),
    // In een toilet staan pot en wastafel; daar is het overal krap.
    ...plan.toiletten.map(({ van, tot, vloer, wand }): Doos => [van, tot, wand, 1.4, vloer, vloer + 2]),
  ];
}

/** Hoe ver het dichtstbijzijnde dat je ziet van deze plek is. */
function afstandTot(dozen: readonly Doos[], omtrek: Omtrek, langs: number, opzij: number, y: number): number {
  const wand = omtrek.breedte(langs, y + 0.9) - Math.abs(opzij);
  return Math.min(wand, ...dozen.filter(([, , , , onder, boven]) => boven > y + 0.12 && onder < y + 1.9)
    .map(([van, tot, links, rechts]) => Math.hypot(Math.max(van - langs, 0, langs - tot), Math.max(links - opzij, 0, opzij - rechts))));
}

test.each(PROEFTREINEN)('%s: je stopt nergens zonder dat je ziet waarom', (beeld) => {
  const { plan, romp } = proefdeel(beeld);
  const [omtrek, dozen, kans] = [omtrekVan(romp), zichtbaar(plan), maakToeval(7)];
  const bakken = [...plan.prullenbakken, ...toiletwanden(plan)];
  const navigatie = maakNavigatie(maakLoopdeel(TREINSTELSEL, { ...plan, bakken }, { kant: null, naam: 't', open: () => false }));
  const mis: string[] = [];
  let gestopt = 0;
  for (let i = 0; i < TOCHTEN; i++) {
    const { van, tot, links, rechts, begin, eind } = plan.vloeren[Math.floor(kans() * plan.vloeren.length)]!;
    let plek = { x: van + kans() * (tot - van), y: (begin + eind) / 2, z: links + kans() * (rechts - links) };
    const [hoek, vloer] = [kans() * 2 * Math.PI, navigatie.vloerBij(plek)];
    if (!vloer) continue;
    plek.y = vloer.hoogte(plek.x, plek.z);
    const [dx, dz] = [Math.cos(hoek), Math.sin(hoek)];
    for (let stap = 0; stap < 400; stap++) {
      const na = navigatie.stap(plek, dx * STAP_M, dz * STAP_M);
      const stil = Math.hypot(na.x - plek.x, na.z - plek.z) < STIL_M;
      plek = na;
      if (!stil) continue;
      gestopt++;
      const voor = afstandTot(dozen, omtrek, plek.x + dx * LIJF_M, plek.z + dz * LIJF_M, plek.y);
      const vrij = Math.min(voor, afstandTot(dozen, omtrek, plek.x, plek.z, plek.y) - LIJF_M);
      if (vrij > ZICHTBAAR_M) mis.push(`${plek.x.toFixed(1)} ${plek.z.toFixed(1)} op ${plek.y.toFixed(1)}: ${vrij.toFixed(2)} m vrij`);
      break;
    }
  }
  expect(gestopt).toBeGreaterThan(TOCHTEN / 2);
  expect(mis).toEqual([]);
});
