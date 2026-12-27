import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { voltooi } from '../../navigatie/werk';
import { vormAuto } from '../model/bouwAuto';
import { MATEN } from '../model/maten';
import type { Autosoort, Geparkeerd } from '../typen';
import { kiesFijn, werkAutobeeld } from './maakAutobeeld';
import { kentekenVan, PLATEN } from './kenteken';

const SOORTEN = Object.keys(MATEN) as Autosoort[];
/** Een vol parkeerterrein om je heen. */
const terrein = Array.from({ length: 400 }, (_, i): Geparkeerd => ({
  id: `auto-${i}`, soort: SOORTEN[i % 5]!, kleur: '#fff', kenteken: i, helling: 0, hoek: 0,
  x: (i % 20) * 2.6 - 25, y: 0, z: Math.floor(i / 20) * 7 - 60,
}));

describe('auto\'s tekenen', () => {
  it('past elk model in zijn maten en staat het op de weg', () => {
    for (const soort of SOORTEN) {
      const { lang, breed, hoog } = MATEN[soort];
      for (const fijn of [0, 1, 2] as const) {
        const vorm = vormAuto(soort, fijn);
        vorm.computeBoundingBox();
        const maat = vorm.boundingBox!.getSize(new THREE.Vector3());
        expect(Math.abs(maat.z - lang), soort).toBeLessThan(0.12);
        expect(maat.y, soort).toBeLessThan(hoog + 0.08);
        expect(maat.x, soort).toBeLessThan(breed + 0.3);
        expect(Math.abs(vorm.boundingBox!.min.y), soort).toBeLessThan(0.02);
        expect([...vorm.getAttribute('position').array].every(Number.isFinite)).toBe(true);
      }
    }
  });

  it('blijft op het drukste parkeerterrein onder de 30.000 driehoeken in twee tekenopdrachten', () => {
    const perVorm = new Map(SOORTEN.flatMap((soort) =>
      ([0, 1, 2] as const).map((fijn) => [`${soort}${fijn}`, vormAuto(soort, fijn).index!.count / 3] as const)));
    const gekozen = kiesFijn(terrein, { x: 0, y: 1.7, z: 0 });
    // Rondom kijken: ruim een kwart van de cirkel is tegelijk in beeld, ook op een liggend scherm.
    for (let kijk = 0; kijk < 2 * Math.PI; kijk += Math.PI / 12) {
      const voor = ({ x, z }: Geparkeerd) => x * Math.sin(kijk) - z * Math.cos(kijk);
      const inBeeld = gekozen.filter(({ auto, ver }) => ver < 4 || voor(auto) / ver > Math.cos(0.9));
      const som = inBeeld.reduce((tel, { auto, fijn }) => tel + perVorm.get(`${auto.soort}${fijn}`)!, 0);
      expect(som, `kijkhoek ${kijk}`).toBeLessThan(30_000);
    }
    const beeld = voltooi(werkAutobeeld());
    beeld.ververs(terrein, { x: 0, y: 1.7, z: 0 });
    expect(beeld.groep.children).toHaveLength(2);
    beeld.opruimen();
  });

  it('heeft alleen kentekens met een klinker, die in Nederland niet bestaan', () => {
    for (let i = 0; i < PLATEN; i++) expect(kentekenVan(i)).toMatch(/^[A-Z]*[AEIOU][A-Z]*-\d\d-[AEIOU]$/);
    expect(new Set(Array.from({ length: PLATEN }, (_, i) => kentekenVan(i))).size).toBe(PLATEN);
  });
});
