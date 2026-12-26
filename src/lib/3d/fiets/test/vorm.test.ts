import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import type { Fietstype } from '../typen';
import { bouwFiets } from '../vorm/bouwFiets';
import { vormGeparkeerd } from '../vorm/geparkeerd';
import { FIETSSOORTEN } from '../vorm/soorten';
import { vormVeraf } from '../vorm/veraf';

const driehoeken = (vorm: BufferGeometry) => vorm.getAttribute('position').count / 3;

describe('vorm', () => {
  it('houdt fietsen in het rek zuinig', () => {
    for (const type of ['stadsfiets', 'moederfiets', 'sportfiets'] as const) {
      expect(driehoeken(vormGeparkeerd(type))).toBeLessThan(3500);
      expect(driehoeken(vormVeraf(type, 1))).toBeLessThan(750);
      expect(driehoeken(vormVeraf(type, 0))).toBeLessThan(140);
    }
  });

  it('geeft handen, voeten en zadel op plekken waar een mens bij kan', () => {
    for (const type of Object.keys(FIETSSOORTEN) as Fietstype[]) {
      const fiets = bouwFiets(type);
      for (const trapper of [0, 1.5, 3, 4.5]) {
        fiets.zetStand({ x: 5, y: 0, z: -3, hoek: 1, snelheid: 4, helling: 0.1, stijging: 0, stuur: 0.2, trapper, gereden: 3 });
        const { handen, voeten, zadel } = fiets.grepen();
        for (const voet of voeten) {
          expect(voet.y).toBeGreaterThan(0.05);
          expect(Math.hypot(voet.x - zadel.x, voet.y - zadel.y, voet.z - zadel.z)).toBeLessThan(0.98);
        }
        for (const hand of handen) {
          expect(hand.y).toBeGreaterThan(0.9);
          expect(Math.hypot(hand.x - zadel.x, hand.z - zadel.z)).toBeLessThan(0.85);
        }
        expect(Math.hypot(handen[0].x - handen[1].x, handen[0].z - handen[1].z)).toBeGreaterThan(0.5);
      }
    }
  });
});
