import { expect, test } from 'vitest';
import { maakKraamwerk } from './kraamwerk';

const PLEK = { x: 10, y: 1, z: -4, hoek: Math.PI, opzij: 1.3 };
const SEC = 1 / 30;

test('blijft achter de tafel, kijkt naar het plein en de voeten schuiven niet', () => {
  for (let zaad = 1; zaad < 8; zaad++) {
    const werk = maakKraamwerk(PLEK, zaad);
    const gebaren = new Set<string>();
    let vorige = { ...werk.volg(0) };
    for (let t = 0; t < 180; t += SEC) {
      const h = werk.volg(SEC);
      gebaren.add(h.gebaar);
      expect(Math.abs(h.x - PLEK.x)).toBeLessThanOrEqual(PLEK.opzij + 1e-6);
      expect(h.z).toBeCloseTo(PLEK.z, 6);
      const stap = Math.abs(h.x - vorige.x);
      expect(stap).toBeLessThanOrEqual(h.snelheid * SEC + 1e-6);
      if (h.gebaar !== 'lopen' && h.gebaar !== 'staan') expect(Math.cos(h.hoek - PLEK.hoek)).toBeGreaterThan(0.99);
      if (h.reik) expect(h.reik.z).toBeGreaterThan(PLEK.z + 0.35);
      vorige = { ...h };
    }
    for (const gebaar of ['pakken', 'weggooien', 'lopen']) expect(gebaren).toContain(gebaar);
  }
});

test('komt naar een klant toe, kijkt die aan en reikt iets aan', () => {
  for (const x of [-1.6, 0, 1.6]) {
    const werk = maakKraamwerk(PLEK, 3);
    for (let t = 0; t < 5; t += SEC) werk.volg(SEC);
    const bezoek = { x: PLEK.x + x, y: 1, z: PLEK.z + 1.6 };
    let h = werk.volg(SEC, { bezoek });
    for (let t = 0; t < 7; t += SEC) h = werk.volg(SEC, { bezoek });
    expect(h.gebaar).toBe('luisteren');
    expect(Math.abs(h.x - bezoek.x)).toBeLessThan(0.6);
    // Met het gezicht naar +z ligt een klant op +x links.
    expect(Math.sign(h.blik!) * Math.sign(bezoek.x - h.x)).toBeLessThanOrEqual(0);
    expect(werk.volg(SEC, { bezoek, praat: true }).gebaar).toBe('praten');
    for (let t = 0; t < 1.5; t += SEC) h = werk.volg(SEC, { bezoek, geeft: true });
    expect(h.gebaar).toBe('weggooien');
    expect(h.reik!.z - h.z).toBeCloseTo(0.66, 2);
    expect(werk.volg(SEC, { bezoek }).reik).toBeUndefined();
  }
});
