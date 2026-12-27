import { describe, expect, it, test } from 'vitest';
import { kiesGesprek, leegGeheugen, maakPersoon, past, type Gesprek, type Omgeving } from '@/lib/gesprek';
import { laadControlezinnen, laadGesprekken } from './index';
import { zinnenVan } from './keuring';
import { voorbeeld } from './voorbeeld';

const lijst = await laadGesprekken();
const controle = lijst.filter(({ als }) => als?.gebeurt === 'kaartcontrole');
const TREIN: Omgeving = { ...voorbeeld({ plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole' }) };
const kan = (nu: Partial<Omgeving>) => controle.filter(({ als }) => past(als, { ...TREIN, ...nu })).map(({ id }) => id);
const zegt = (deel: Gesprek) => Object.values(deel.knopen).flatMap(({ weerzien }) => weerzien ?? []).concat(zinnenVan(deel));

describe('kaartcontrole', () => {
  it('kan op minstens twaalf manieren, altijd met de conducteur', () => {
    expect(controle.length).toBeGreaterThanOrEqual(12);
    expect(controle.filter(({ rol }) => rol !== 'conducteur')).toEqual([]);
  });

  it('gebeurt alleen in een rijdende trein', () => {
    for (const ingecheckt of [true, false]) {
      expect(kan({ ingecheckt }).length).toBeGreaterThanOrEqual(3);
      expect(kan({ ingecheckt, rijdt: false })).toEqual([]);
      expect(kan({ ingecheckt, rijdt: undefined })).toEqual([]);
      expect(kan({ ingecheckt, plek: 'perron' })).toEqual([]);
      expect(kan({ ingecheckt, gebeurt: [] })).toEqual([]);
    }
  });

  it('klopt met of je bent ingecheckt; weten we dat niet, dan zegt de conducteur er niets over', () => {
    expect(kan({ ingecheckt: true })).not.toContain('controle-vergeten');
    expect(kan({ ingecheckt: false })).toEqual(expect.arrayContaining(['controle-vergeten', 'controle-zwartrijder']));
    expect(kan({ ingecheckt: false })).not.toContain('controle-ingecheckt');
    expect(kan({ ingecheckt: undefined })).toEqual(['controle-telefoon-leeg']);
  });

  it('gaat voor op elk ander gesprek met de conducteur', () => {
    const conducteur = maakPersoon(4, 'volwassen', { rol: 'conducteur' });
    const nu = { ...TREIN, ingecheckt: true };
    for (const toeval of [0, 0.25, 0.5, 0.75, 0.99]) {
      const aanbod = kiesGesprek(lijst, nu, conducteur, leegGeheugen(), () => toeval);
      expect(aanbod?.soort === 'gesprek' && aanbod.gesprek.als?.gebeurt).toBe('kaartcontrole');
    }
  });

  it('noemt geen boete, bedrag of getal in cijfers', () => {
    expect(controle.flatMap(zegt).filter((zin) => /\d|€|\beuro\b|\bboetes?\b|\bpolitie\b/i.test(zin))).toEqual([]);
  });
});

test('op elk uur is er meer dan één openingszin voor de controle', async () => {
  const zinnen = await laadControlezinnen();
  const uren = Array.from({ length: 24 }, (_, uur) => new Date(Date.UTC(2026, 1, 10, uur, 30)));
  expect(uren.filter((moment) => zinnen.filter(({ als }) => past(als, { ...TREIN, moment })).length < 2)).toEqual([]);
  expect(zinnen.filter(({ tekst }) => tekst.length > 110)).toEqual([]);
});
