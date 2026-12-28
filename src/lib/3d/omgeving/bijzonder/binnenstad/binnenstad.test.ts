import { describe, expect, test } from 'vitest';
import { kiesPandstijl, metKenmerk } from '../../pand/uiterlijk/stijl';
import { BINNENSTAD } from '.';

const huizen = Object.entries(BINNENSTAD);

describe('gevels in het centrum en Hof van Delft', () => {
  test('elk huis heeft een geldig nummer en minstens een kant aan straat', () => {
    expect(huizen.length).toBeGreaterThan(4500);
    for (const [bag, { voor }] of huizen) {
      expect(bag).toMatch(/^05031\d{11}$/);
      expect(voor!.length).toBeGreaterThan(0);
      expect(voor!.every((richting) => Math.abs(richting) <= 180)).toBe(true);
    }
  });

  test('alleen wat in het monumentenregister staat, heet een bron', () => {
    const bron = huizen.filter(([, { herkomst }]) => herkomst === 'bron');
    expect(bron.length).toBeGreaterThan(300);
    expect(bron.every(([, { top, raamvorm, muurmateriaal, ramen, plint }]) =>
      [top, raamvorm, muurmateriaal, ramen, plint].some((wat) => wat !== undefined))).toBe(true);
    expect(huizen.filter(([, { herkomst }]) => herkomst !== 'bron').every(([, { top }]) => top === undefined)).toBe(true);
  });

  test('een woonhuis krijgt geen winkelpui en een winkel wel, wat we ook gokten', () => {
    for (let i = 0; i < 40; i++) {
      const bag = `05031000000${String(i).padStart(5, '0')}`;
      const gok = kiesPandstijl({ bag, bouwjaar: 1700, glasdak: false, hoogte: 11, goot: 9, grondvlak: 80, schuin: 1, x: 0, z: 0 }, bag);
      expect(metKenmerk(gok, { winkel: false, herkomst: 'geschat' }).plint).toBe('voordeur');
      expect(metKenmerk(gok, { winkel: true, herkomst: 'geschat' }).plint).toBe('winkel');
    }
  });

  test('een gepleisterd huis krijgt een kleur van pleisterwerk', () => {
    const pand = { bouwjaar: 1700, glasdak: false, hoogte: 11, goot: 9, grondvlak: 80, schuin: 1, x: 0, z: 0 };
    for (let i = 0; i < 20; i++) expect(kiesPandstijl({ ...pand, bag: `${i}` }, `${i}`, 'stuc').muurmateriaal).toBe('stuc');
  });
});
