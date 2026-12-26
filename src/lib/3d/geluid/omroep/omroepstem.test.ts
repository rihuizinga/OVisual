import { beforeEach, expect, test, vi } from 'vitest';
import type { Vertrek } from '@/services/ov/types';
import { maakOmroepstem } from './omroepstem';
import { rijdtBinnen, staatKlaar, vertrekt } from './stationsomroep';
import { knipZin } from './zinsdelen';

const OM = '2026-12-26T15:10:00+01:00';
const vertrek = (extra: Partial<Vertrek> = {}): Vertrek => ({
  rit: '1', naam: 'Intercity', vervoerder: 'NS', bestemming: 'Vlissingen', via: ['Rotterdam C.', 'Dordrecht', 'Roosendaal'], richting: null,
  gepland: OM, verwacht: OM, spoor: '3', spoorGewijzigd: false, vervalt: false, meldingen: [], reden: null, opStation: false, ...extra,
});

/** Wat er op een gewone middag echt uit Delft vertrekt. */
const DELFT: readonly Partial<Vertrek>[] = [
  { naam: 'Sprinter', bestemming: 'Den Haag Centraal', spoor: '2', via: ['Rijswijk', 'Moerwijk', 'Den Haag HS'] },
  { bestemming: 'Amsterdam Centraal', spoor: '1', via: ['Den Haag HS', 'Leiden C.', 'Heemstede-A.', 'Haarlem'] },
  { naam: 'Sprinter', bestemming: 'Dordrecht', spoor: '4', via: ['Delft Campus', 'Schiedam C.', 'Rotterdam C.', 'Blaak'] },
  { bestemming: 'Venlo', spoor: '1', via: ['Den Haag HS', 'Schiphol Airport', 'Utrecht C.', 'Eindhoven C.'] }, {},
];

test('elke omroep voor de treinen in Delft past helemaal in de ingesproken stukjes', () => {
  for (const extra of DELFT) {
    const trein = vertrek(extra);
    for (const { spraak: zin } of [rijdtBinnen(trein), vertrekt(trein), staatKlaar(trein, false)]) expect(knipZin(zin), zin).not.toBeNull();
  }
});

test('een station krijgt aan het eind van de zin een andere toon, en een onbekend woord gaat niet mee', () => {
  expect(knipZin('De trein op spoor vier is de Sprinter naar Delft Campus, via Delft en Rijswijk.')!.map(({ naam }) => naam)).toEqual(
    ['de trein op spoor vier is', 'de sprinter naar', 'delft campus', 'via', 'delft', 'en', 'rijswijk.']);
  expect(knipZin('De Sprinter naar Delfzijl vertrekt zo van spoor vier.')).toBeNull();
  expect(knipZin('')).toBeNull();
});

const motor = { ctx: {}, omroep: vi.fn(() => vi.fn()) };
const toestel = { zeg: vi.fn(() => true), stop: vi.fn() };
const stemmen = {
  laad: vi.fn(),
  duur: vi.fn((): number | null => 1),
  pakUit: vi.fn((): Promise<AudioBuffer | null> => Promise.resolve({} as AudioBuffer)),
};
const stem = maakOmroepstem({ motor: () => motor as never, stemmen, toestel, schuif: () => 0.5 });
const { spraak } = vertrekt(vertrek());
beforeEach(() => vi.clearAllMocks());

test('de eigen stem praat als alles er is, en anders het toestel', async () => {
  const klaar = vi.fn();
  expect(stem.zeg(spraak, 1, klaar, 'station')).toBe(true);
  await vi.waitFor(() => expect(motor.omroep).toHaveBeenCalledWith(expect.any(Array), 'station', 1, expect.any(Function)));
  expect(toestel.zeg).not.toHaveBeenCalled();
  stem.stop();
  expect(motor.omroep.mock.results[0]!.value).toHaveBeenCalledOnce();
  stemmen.duur.mockReturnValueOnce(null);
  stem.zeg(spraak, 0.8, klaar, 'station');
  stem.zeg('Iets heel anders.', 0.8, klaar, 'station');
  expect(toestel.zeg.mock.calls).toEqual([[spraak, 0.4, klaar, 'station'], ['Iets heel anders.', 0.4, klaar, 'station']]);
});

test('wie op tijd stopt, hoort niets meer', async () => {
  stem.zeg(spraak, 1, () => {}, 'station');
  stem.stop();
  await Promise.resolve();
  await new Promise((af) => setTimeout(af, 0));
  expect(motor.omroep).not.toHaveBeenCalled();
});
