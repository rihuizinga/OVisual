import { expect, test } from 'vitest';
import { laadGesprekken } from '@/gesprekken';
import { begin, kiesGesprek, leegGeheugen, maakPersoon, type Balie } from '@/lib/gesprek';
import { omgevingAanBalie, treinVan } from './trein';

const MOMENT = Date.parse('2026-12-28T08:00:00+01:00');
const VERTREKKEN = [
  { spoor: '2', verwacht: '2026-12-28T08:09:00+01:00', gepland: '2026-12-28T08:04:00+01:00', bestemming: 'Dordrecht' },
  { spoor: '1', verwacht: '2026-12-28T08:06:00+01:00', gepland: '2026-12-28T08:06:00+01:00', bestemming: 'Leiden Centraal' },
  { spoor: '2', verwacht: '2026-12-28T07:59:00+01:00', bestemming: 'Vertrokken' },
];
const aan = (balie: Balie, vertrekken = VERTREKKEN) =>
  omgevingAanBalie(balie, { station: { code: 'DT', naam: 'Delft' }, weer: null, vertrekken, moment: MOMENT });

test('noemt de eerstvolgende trein, van alle sporen of van één', () => {
  expect(treinVan(VERTREKKEN, MOMENT)).toEqual({ spoor: '1', vertrek: '08:06', bestemming: 'Leiden Centraal', vertragingMin: 0 });
  expect(treinVan(VERTREKKEN, MOMENT, '2')).toEqual({ spoor: '2', vertrek: '08:09', bestemming: 'Dordrecht', vertragingMin: 5 });
  expect(treinVan(VERTREKKEN, MOMENT, '9')).toEqual({});
});

test('alleen de reisinformatie weet van treinen', () => {
  expect(aan('reisinfobalie')).toMatchObject({ bij: ['reisinfobalie'], bestemming: 'Leiden Centraal', spoor: '1' });
  expect(aan('gemeentebalie')).not.toHaveProperty('bestemming');
});

test('een marktkraam staat buiten en weet niets van treinen', () => {
  expect(aan('kaaskraam')).toMatchObject({ bij: ['kaaskraam'], plek: 'buiten' });
  expect(aan('kaaskraam')).not.toHaveProperty('bestemming');
  expect(aan('gemeentebalie').plek).toBe('hal');
});

test('de reisinformatie leest de echte trein voor, of zegt eerlijk dat het scherm leeg is', async () => {
  const lijst = await laadGesprekken();
  const persoon = maakPersoon(3, 'volwassen', { rol: 'reisinfo' });
  const gesprek = (id: string, vertrekken = VERTREKKEN) => {
    const nu = aan('reisinfobalie', vertrekken);
    const aanbod = kiesGesprek(lijst.filter((deel) => deel.id === id), nu, persoon, leegGeheugen());
    const vanaf = id === 'info-welk-spoor' ? 'eerst' : 'begin';
    return aanbod?.soort === 'gesprek' ? begin({ ...aanbod, vanaf }, nu, persoon).bellen : null;
  };
  expect(gesprek('info-welk-spoor')?.join(' ')).toContain('Leiden Centraal. Spoor 1, verwacht om 08:06.');
  expect(gesprek('info-weet-het-niet')).toBeNull();
  expect(gesprek('info-welk-spoor', [])).toBeNull();
  expect(gesprek('info-weet-het-niet', [])?.join(' ')).toContain('mijn scherm geeft nu niks door');
});
