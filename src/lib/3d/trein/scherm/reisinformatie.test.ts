import { expect, test, vi } from 'vitest';
import { maakEtappe, maakStop } from '@/lib/testdata';
import { maakReisinformatie, VERS_MS } from './reisinformatie';
import type { Ritscherm } from './ritscherm';
import { bestemmingUit, haltesVooruit, maakAchterstand, maakSchermdienst } from './schermdienst';

const NU = Date.parse('2026-12-26T12:20:00.000Z');
const [DELFT, SCHIEDAM] = [maakStop('Delft', '12:18'), maakStop('Schiedam Centrum', '12:24')];
const ROTTERDAM = maakStop('Rotterdam Centraal', '12:30');
const STOPS = [DELFT, SCHIEDAM, ROTTERDAM];
const later = { ...SCHIEDAM, verwacht: '2026-12-26T12:26:00.000Z', spoor: '4' };

test('onderweg komen nieuwe tijden en sporen vanzelf op het scherm', async () => {
  const zet = vi.fn<(scherm: Ritscherm) => void>();
  const vers = vi.fn(async () => maakEtappe(DELFT, ROTTERDAM, { tussenstops: [later] }));
  const info = maakReisinformatie({ naam: 'Intercity naar Rotterdam Centraal', plan: { stops: STOPS, vers } }, zet);
  info.ververs(NU);
  expect(zet.mock.lastCall![0]).toMatchObject({ naar: 'Rotterdam Centraal', klok: '13:20', volgende: { later: 0 } });
  expect(vers).not.toHaveBeenCalled();
  info.ververs(NU + VERS_MS);
  await vi.waitFor(() => expect(info.stops()[1]).toEqual(later));
  expect(info.aankomst()).toBe(Date.parse(later.verwacht));
  info.ververs(NU + VERS_MS + 1000);
  expect(zet.mock.lastCall![0]).toMatchObject({ klok: '13:21', volgende: { later: 2, spoor: '4' } });
});

test('een andere rit of een storing verandert niets', async () => {
  const antwoorden = [Promise.resolve(maakEtappe(DELFT, ROTTERDAM)), Promise.resolve(null), Promise.reject(new Error('storing'))];
  const vers = vi.fn(() => antwoorden.shift()!);
  const info = maakReisinformatie({ naam: 'Sprinter naar Rotterdam Centraal', plan: { stops: STOPS, vers } }, () => {});
  for (let i = 0; i <= 3; i++) {
    info.ververs(NU + i * VERS_MS);
    await Promise.resolve();
  }
  expect(vers).toHaveBeenCalledTimes(3);
  expect(info.stops()).toEqual([DELFT, SCHIEDAM, ROTTERDAM]);
});

test('het scherm wordt alleen opnieuw getekend als er iets verandert', () => {
  const zet = vi.fn();
  const toon = maakSchermdienst(zet);
  const rit = () => ({ bestemming: 'Venlo', stops: [SCHIEDAM] });
  for (let sec = 0; sec < 90; sec++) toon(NU + sec * 1000, rit);
  expect(zet).toHaveBeenCalledTimes(2);
});

test('welke halte de volgende is, hangt af van of de trein nog binnenkomt', () => {
  const komend = [SCHIEDAM, ROTTERDAM];
  expect(haltesVooruit('komt', komend, null)).toEqual(komend);
  expect(haltesVooruit('staat', komend, null)).toEqual([ROTTERDAM]);
  expect(haltesVooruit('weg', null, [DELFT, ...komend])).toEqual(komend);
  expect(haltesVooruit('komt', null, null)).toBeNull();
  expect(bestemmingUit('Intercity naar Den Haag Centraal')).toBe('Den Haag Centraal');
});

test('haalt de trein zijn tijd niet meer, dan staat er geen tijd die al voorbij is', () => {
  const zet = vi.fn<(scherm: Ritscherm) => void>();
  const info = maakReisinformatie({ naam: 'Sprinter naar Rotterdam Centraal', plan: { stops: STOPS } }, zet);
  const nu = NU + 9 * 60_000;
  info.ververs(nu, nu + 60_000);
  expect(zet.mock.lastCall![0]).toMatchObject({ klok: '13:29', volgende: { tijd: '13:24', later: 6 }, daarna: [{ later: 6 }] });
  // De rit zelf houdt de tijden van NS.
  expect(info.stops()).toEqual(STOPS);
});

test('een trein die aan het perron blijft wachten, loopt steeds verder achter en houdt dat na het vertrek', () => {
  const achterstand = maakAchterstand();
  const tijden = { komst: null, vertrek: NU };
  const minuut = 60_000;
  expect(achterstand({ fase: 'staat', nog: 60 }, NU - minuut, NU, tijden)).toBe(0);
  expect(achterstand({ fase: 'staat', nog: 30 }, NU + 10 * minuut, NU, tijden)).toBe(10.5 * minuut);
  expect(achterstand({ fase: 'weg', nog: 0 }, NU + 15 * minuut, NU, tijden)).toBe(10.5 * minuut);
  // Meldt NS zelf een latere vertrektijd, dan telt die ook als hij nog lang moet staan.
  expect(maakAchterstand()({ fase: 'staat', nog: 0 }, NU, NU + 6 * minuut, tijden)).toBe(6 * minuut);
});

test('wie te laat binnenrijdt, noemt op het scherm geen tijd die voorbij is', () => {
  const tijden = { komst: NU, vertrek: NU + 60_000 };
  expect(maakAchterstand()({ fase: 'komt', nog: Infinity }, NU + 120_000, NU, tijden)).toBe(120_000);
  expect(maakAchterstand()({ fase: 'komt', nog: Infinity }, NU - 20_000, NU, tijden)).toBe(0);
});
