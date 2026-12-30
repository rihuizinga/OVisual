import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import type { Aarde } from '../../wereld/aarde/aarde';
import { STIL } from '../../wereld/bediening';
import { maakLigging } from '../../wereld/waar/ligging';
import { maakSpeler } from '../../wereld/speler';
import { straat, straatnavigatie as navigatie, zetNoordeinde } from '../vloot/speelproef';

/** Zo ver uitgezoomd hang je hoog boven de stad. */
const [LAAG, HOOG] = [5, 400];
const station = { midden: { lat: 52, lng: 4 }, gaten: [], vervangt: [] };

/** Iemand die vliegt, met alles wat dan elk beeld gebeurt. `volg` is aangeroepen zodra het station losgelaten is. */
function vlucht(x: number, z: number, code = 'DT') {
  const volg = vi.fn();
  const speler = maakSpeler({ x, y: 0, z, hoek: 0 });
  const aarde = { midden: () => station.midden, volg, ga: vi.fn() } as unknown as Aarde;
  const ligging = maakLigging({ aarde, station, speler, anker: new THREE.Group(), code, straatOnder: straat.straatOnder });
  const landing = (plek: Parameters<typeof straat.landing>[0]) => (ligging.thuis() ? straat.landing(plek) : null);
  return {
    speler, volg,
    vlieg(zoom: number, sec: number, stuur = STIL) {
      for (let i = 0; i < sec * 20; i++) {
        speler.ververs(1 / 20, stuur, 0, zoom, { navigatie, landing, zweefhoogte: 45 });
        straat.ververs(speler);
        if (speler.bezig() === 'vliegen') ligging.ververs(speler.stand());
      }
    },
  };
}

test('bij Noordeinde stijg je op en land je weer op straat; zonder straat laat je het station los', { timeout: 60_000 }, async () => {
  expect(await zetNoordeinde(true)).toBe(true);
  const { speler, volg, vlieg } = vlucht(-332, -1088);
  vlieg(HOOG, 5);
  expect(speler.bezig()).toBe('vliegen');
  expect(speler.stand().y).toBeGreaterThan(40);
  vlieg(LAAG, 20);
  expect(speler.bezig()).toBe('lopen');
  expect(navigatie.vloerBij(speler.stand())?.soort).toBe('straat');
  expect(volg).not.toHaveBeenCalled();

  // Even ver naar het noorden, maar buiten de straten van Noordeinde, in een stad waar verder geen wijken komen.
  const leeg = vlucht(600, -1088, 'UT');
  leeg.vlieg(HOOG, 1);
  expect(leeg.volg).toHaveBeenCalled();

  // Is het losse stuk weer weg, dan laat je het station ook boven Noordeinde los.
  expect(await zetNoordeinde(false)).toBe(false);
  const zonder = vlucht(-332, -1088, 'UT');
  zonder.vlieg(HOOG, 1);
  expect(zonder.volg).toHaveBeenCalled();
});
