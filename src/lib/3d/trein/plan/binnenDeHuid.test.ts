import { expect, test } from 'vitest';
import { omtrekVan } from './maakPlan';
import { proefdeel, PROEFTREINEN } from './proeftrein';
import { Romp } from '../treinGeometrie';
import { bouwAankleding } from '../vorm/aankleding';
import { bouwBinnen, bouwLampen } from '../vorm/binnen';
import { Bouwer } from '../vorm/bouwer';
import { bouwBekleding, verdiep } from '../vorm/huid';

test.each(PROEFTREINEN)('de binnenkant van %s steekt nergens door de buitenkant', (beeld) => {
  const { vorm, romp: zijkant, plan } = proefdeel(beeld);
  const diep = verdiep(vorm, plan);
  const romp = new Romp(diep, zijkant.grenzen.map((langs) => langs / zijkant.lengte));
  const omtrek = omtrekVan(romp);
  const uit = new Bouwer();
  bouwBinnen(uit, romp, omtrek, plan);
  bouwAankleding(uit, omtrek, plan);
  bouwLampen(uit, plan);
  for (const geometrie of [uit.maak(), bouwBekleding(diep, romp, omtrek, plan)]) {
    const plek = geometrie.getAttribute('position');
    for (let i = 0; i < plek.count; i++) {
      const [langs, hoogte, opzij] = [plek.getX(i), plek.getY(i), plek.getZ(i)];
      // De bodemplaat ligt zelf op de rand; daaronder is geen wand om doorheen te steken.
      if (hoogte < romp.vloer(langs) + 0.02) continue;
      const over = Math.abs(opzij) - romp.breedteOp(langs, hoogte);
      if (over > -0.02) throw new Error(`op ${langs.toFixed(2)} m, ${hoogte.toFixed(2)} hoog steekt er ${over.toFixed(2)} m uit`);
    }
  }
  expect(plan.stoelen.length).toBeGreaterThan(100);
});
