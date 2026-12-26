import { expect, test } from 'vitest';
import { naarWeer } from './weer.ts';

const meting = (weather_code: number, precipitation = 0) =>
  naarWeer({ current: { interval: 900, temperature_2m: 3.6, precipitation, cloud_cover: 80, weather_code, wind_speed_10m: 18 } });

test('rekent neerslag per kwartier om naar sterkte', () => {
  const regen = { omschrijving: 'regen', neerslag: 'regen', sterkte: 0.5 };
  expect(meting(63, 0.625)).toEqual({ ...regen, temperatuur: 4, bewolking: 0.8, mist: false, wind: 5 });
});

test.each([[0, 'helder', 'geen'], [48, 'mist', 'geen'], [75, 'sneeuw', 'sneeuw'], [82, 'buien', 'regen'], [86, 'sneeuwbuien', 'sneeuw']])(
  'vertaalt weercode %i naar %s',
  (code, omschrijving, neerslag) => expect(meting(code)).toMatchObject({ omschrijving, neerslag }),
);
