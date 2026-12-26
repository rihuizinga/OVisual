import { describe, expect, test } from 'vitest';
import { omtrekVan } from './maakPlan';
import { proefdeel, PROEFTREINEN } from './proeftrein';
import { vloerhoogte, type Stoelplek, type Vloervlak } from './typen';
import { STOEL_BREED, STOEL_DIEP } from './vakken';

/** Raken twee vloeren elkaar zo dat je eroverheen kunt lopen? */
function sluitAan(a: Vloervlak, b: Vloervlak): boolean {
  const [van, tot] = [Math.max(a.van, b.van), Math.min(a.tot, b.tot)];
  const breed = Math.min(a.rechts, b.rechts) - Math.max(a.links, b.links);
  if (tot - van < 0.04 || breed < 0.4) return false;
  return Math.abs(vloerhoogte(a, (van + tot) / 2) - vloerhoogte(b, (van + tot) / 2)) < 0.3;
}

function bereikbaar(vloeren: Vloervlak[], begin: Vloervlak): Set<Vloervlak> {
  const gezien = new Set([begin]);
  const rij = [begin];
  while (rij.length) {
    const hier = rij.pop()!;
    for (const vloer of vloeren) {
      if (gezien.has(vloer) || !sluitAan(hier, vloer)) continue;
      gezien.add(vloer);
      rij.push(vloer);
    }
  }
  return gezien;
}

const dieptes = ({ kijk }: Stoelplek) => (kijk[0] ? [STOEL_DIEP, STOEL_BREED / 2] : [STOEL_BREED / 2, 0.22]);

describe.each(PROEFTREINEN)('%s', (beeld) => {
  const { plan, romp } = proefdeel(beeld);
  const omtrek = omtrekVan(romp);
  const balkons = plan.vloeren.filter(({ soort }) => soort === 'balkon');

  test('elke deur komt uit op een balkon', () => {
    expect(plan.deuren.length).toBeGreaterThanOrEqual(6);
    for (const deur of plan.deuren) {
      expect(balkons.some((vloer) => vloer.van < deur.van && vloer.tot > deur.tot && vloer.begin === deur.onder)).toBe(true);
    }
  });

  test('er zijn genoeg stoelen, en geen ervan staat in de weg of door de wand', () => {
    expect(plan.stoelen.length / plan.lengte).toBeGreaterThan(2);
    for (const stoel of [...plan.stoelen, ...plan.klapstoelen]) {
      const [diep, half] = dieptes(stoel) as [number, number];
      for (const vloer of plan.vloeren) {
        const opLoop = stoel.langs + diep > vloer.van && stoel.langs - diep < vloer.tot
          && stoel.opzij + half > vloer.links + 0.005 && stoel.opzij - half < vloer.rechts - 0.005;
        const verschil = Math.abs(vloerhoogte(vloer, stoel.langs) - stoel.hoogte);
        if (opLoop && verschil < 1.8) throw new Error(`stoel op ${stoel.langs.toFixed(1)} staat op ${vloer.soort}`);
      }
      const buiten = Math.abs(stoel.opzij) + half;
      expect(buiten).toBeLessThanOrEqual(omtrek.breedte(stoel.langs, stoel.hoogte + 1.2) + 0.001);
    }
  });

  test('stoelen staan niet in elkaar', () => {
    const alle = [...plan.stoelen, ...plan.klapstoelen];
    alle.forEach((a, i) => {
      for (const b of alle.slice(i + 1)) {
        if (a.hoogte !== b.hoogte || Math.abs(a.opzij - b.opzij) > 0.4) continue;
        expect(Math.abs(a.langs - b.langs)).toBeGreaterThan(0.5);
      }
    });
  });

  test('vanaf elke deur kom je bij elke stoel', () => {
    // Looplijnen helpen de routezoeker; zonder die lijnen moet alles ook al aansluiten.
    const vloeren = plan.vloeren.filter(({ soort }) => soort !== 'looplijn');
    const bereik = bereikbaar(vloeren, balkons[0]!);
    expect(bereik.size).toBe(vloeren.length);
    for (const stoel of [...plan.stoelen, ...plan.klapstoelen]) {
      const gang = plan.vloeren.some((vloer) => vloer.van <= stoel.langs && vloer.tot >= stoel.langs
        && Math.abs(vloerhoogte(vloer, stoel.langs) - stoel.hoogte) < 0.01);
      expect(gang).toBe(true);
    }
  });

  test('alles blijft binnen de trein', () => {
    for (const dek of plan.dekken) {
      for (const langs of [dek.van + 0.1, dek.tot - 0.1]) expect(dek.plafond).toBeLessThan(romp.dak(langs) - 0.1);
    }
    for (const blok of [...plan.tafels, ...plan.prullenbakken]) {
      expect(Math.abs(blok.opzij) + blok.maat[1] / 2).toBeLessThanOrEqual(omtrek.breedte(blok.langs, blok.hoogte) + 0.001);
    }
  });
});

test('dubbeldekkers hebben twee dekken, eerste klas staat waar NS een 1 tekent', () => {
  const hoogtes = (beeld: string) => new Set(proefdeel(beeld).plan.stoelen.map(({ hoogte }) => hoogte.toFixed(1)));
  expect([...hoogtes('virm_4')].sort()).toEqual(['0.4', '1.1', '2.4']);
  expect(hoogtes('sng_3').size).toBe(1);
  expect(proefdeel('virm_4').plan.stoelen.filter(({ klasse }) => klasse === 1).length).toBeGreaterThan(30);
});
