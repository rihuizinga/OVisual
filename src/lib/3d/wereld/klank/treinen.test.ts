import { expect, test, vi } from 'vitest';
import type { Ruimte } from '@/lib/3d/geluid/typen';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import { maakTreinklank } from './treinen';

const PERRON = { x: 0, y: -8, z: 0 };

function opzet({ inTunnel = true } = {}) {
  const wegLus = vi.fn();
  const geluid = {
    speel: vi.fn(),
    voegToe: vi.fn<(bron: object) => () => void>(() => wegLus),
    voegTreinToe: vi.fn<(trein: object) => () => void>(() => vi.fn()),
  };
  const deuren = { dicht: false };
  const trein = {
    rit: '1', familie: 'sng', snelheid: () => 0, kop: () => PERRON, staart: () => PERRON, ikBinnen: false, trein: { deuren },
  };
  const stand = { ik: PERRON, ruimte: 'ondergronds' as Ruimte, binnen: false };
  const bediening = vi.fn(() => vi.fn());
  const klank = maakTreinklank({
    geluid: geluid as never, bediening: bediening as never, ik: () => stand.ik, ruimte: () => stand.ruimte, inTunnel,
    mijn: () => (stand.binnen ? trein : null),
  });
  return { geluid, trein: trein as unknown as Haltetrein, stand, klank, deuren, wegLus, bediening };
}
const doorlaat = ({ geluid }: ReturnType<typeof opzet>) => (geluid.voegTreinToe.mock.calls[0]![0] as { doorlaat: () => number }).doorlaat();

test('deuren klinken alleen dichtbij, en die van je eigen trein van binnen', () => {
  const { geluid, stand, klank } = opzet();
  klank.halte('deurOpen', { ...PERRON, x: 60 }, '1');
  expect(geluid.speel).not.toHaveBeenCalled();
  klank.halte('deurOpen', { ...PERRON, x: 6 }, '1');
  expect(geluid.speel).toHaveBeenLastCalledWith('deurOpen', { ...PERRON, x: 6 }, 'station');
  stand.binnen = true;
  klank.halte('deurDicht', PERRON, '1');
  expect(geluid.speel).toHaveBeenLastCalledWith('deurDicht', PERRON, 'trein');
  klank.halte('deurDicht', PERRON, 'andere trein');
  klank.halte('fluitje', { ...PERRON, x: 60 }, '1');
  expect(geluid.speel.mock.calls.slice(-2).map(([, , zone]) => zone as string)).toEqual(['station', 'station']);
});

test('op straat hoor je de trein in de tunnel bijna niet, maar boven de grond gewoon', () => {
  const diep = opzet();
  diep.klank.trein(diep.trein);
  expect(diep.bediening).toHaveBeenCalledOnce();
  expect(doorlaat(diep)).toBe(1);
  Object.assign(diep.stand, { ik: { ...PERRON, y: 0 }, ruimte: 'hal' });
  const hal = doorlaat(diep);
  diep.stand.ruimte = 'buiten';
  expect(doorlaat(diep)).toBeLessThan(hal);
  diep.klank.halte('fluitje', PERRON, '1');
  expect(diep.geluid.speel).not.toHaveBeenCalled();
  const hoog = opzet({ inTunnel: false });
  hoog.klank.trein(hoog.trein);
  Object.assign(hoog.stand, { ik: { ...PERRON, y: 0 }, ruimte: 'buiten' });
  expect(doorlaat(hoog)).toBe(1);
});

test('binnen hoor je de ventilatie, en het perron zolang de deuren open zijn', () => {
  const { geluid, stand, klank, deuren, wegLus } = opzet();
  klank.ververs();
  expect([geluid.voegToe.mock.calls.length, klank.deurenOpen()]).toEqual([0, false]);
  stand.binnen = true;
  klank.ververs();
  klank.ververs();
  expect(geluid.voegToe).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ soort: 'interieur' }));
  expect(klank.deurenOpen()).toBe(true);
  deuren.dicht = true;
  expect(klank.deurenOpen()).toBe(false);
  stand.binnen = false;
  klank.ververs();
  expect(wegLus).toHaveBeenCalledOnce();
});
