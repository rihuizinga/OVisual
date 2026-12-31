import { expect, test, vi } from 'vitest';
import type { Luisteraars } from '../bouw/luisteraars';
import type { Wereldbouw } from '../spel/bouwWereld';
import { maakLaden, UITGECHECKT, type Beginstand } from './maakLaden';

function berichten(stand: Beginstand): string[] {
  const speler = { stand: () => ({ x: 0, y: 0, z: 0, hoek: 0 }) };
  const bouw = { speler, kijker: { kijk: { hoek: 0 } }, station: { midden: { lat: 52, lng: 4 } } };
  const bijBericht = vi.fn();
  maakLaden(bouw as unknown as Wereldbouw, stand, { bijBericht } as unknown as Luisteraars);
  return bijBericht.mock.calls.flat();
}

test('was je ingecheckt en koos je een andere plek, dan hoor je dat je bent uitgecheckt, ook bij een station', () => {
  expect(berichten({ begin: { id: 'DT', uitgecheckt: true } })).toEqual([UITGECHECKT]);
  expect(berichten({ begin: { id: 'DT:Markt', uitgecheckt: true } })).toEqual([UITGECHECKT]);
  expect(berichten({ begin: { id: 'DT' } })).toEqual([]);
});

test('kom je later terug op je eigen plek, dan hoor je dat niet nog eens', () => {
  expect(berichten({ begin: { id: 'DT', uitgecheckt: true }, terug: {} as Beginstand['terug'] })).toEqual([]);
});

/** Alles staat er al; `binnen` is onder een dak. */
function komBinnen(stand: Beginstand, binnen = false, mobiel = false) {
  const landing = { hang: vi.fn(), daal: vi.fn(), bezig: () => false };
  const maakKlaar = vi.fn(() => new Promise(() => {}));
  const bouw = {
    landing, speler: { stand: () => ({ x: 0, y: 0, z: 0, hoek: 0 }) }, kijker: { kijk: { hoek: 0 }, las() {} },
    station: { midden: { lat: 52, lng: 4 }, metStraten: false, binnen: () => binnen },
    aarde: { grondLigt: () => true, schuift: () => false, wachtOpHuizen: () => ({ klaar: () => true, stop() {} }) },
    reizigers: { mensen: () => [{}] }, toneel: { maakKlaar },
  };
  vi.useFakeTimers();
  const laden = maakLaden(bouw as unknown as Wereldbouw, stand, { bijBericht: vi.fn() } as unknown as Luisteraars);
  laden.binnen.vertrekken();
  laden.binnen.weer({} as never);
  laden.ververs();
  expect(landing.daal).not.toHaveBeenCalled();
  if (!mobiel) vi.advanceTimersByTime(16_000);
  laden.ververs();
  vi.useRealTimers();
  if (mobiel) {
    expect(maakKlaar).not.toHaveBeenCalled();
    expect(laden.achterScherm()).toBe(false);
  }
  expect(landing.daal).toHaveBeenCalled();
  return landing;
}

test('ook als het klaarzetten te lang duurt, kom je uit de lucht', () => {
  expect(komBinnen({}).hang).toHaveBeenCalled();
});

test('kom je terug of begin je onder een dak, dan sta je er meteen', () => {
  expect(komBinnen({ terug: {} as Beginstand['terug'] }).hang).not.toHaveBeenCalled();
  expect(komBinnen({}, true).hang).not.toHaveBeenCalled();
});

test('op mobiel start je direct op de gekozen plek zonder de hele stad voor te bereiden', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  try {
    expect(komBinnen({}, false, true).hang).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});
