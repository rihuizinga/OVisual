import { expect, test } from 'vitest';
import { naarWeer, weerVanToen } from './weer';

const meting = (weather_code: number, precipitation = 0) =>
  naarWeer({ current: {
    time: '2026-12-26T12:15', interval: 900, temperature_2m: 3.6, precipitation, cloud_cover: 80, weather_code, wind_speed_10m: 18,
  } });

test('rekent neerslag per kwartier om naar sterkte', () => {
  const regen = { omschrijving: 'regen', neerslag: 'regen', sterkte: 0.5 };
  const gemeten = '2026-12-26T12:15:00.000Z';
  expect(meting(63, 0.625)).toEqual({ gemeten, ...regen, temperatuur: 4, bewolking: 0.8, mist: false, wind: 5 });
});

test.each([[0, 'helder', 'geen'], [48, 'mist', 'geen'], [75, 'sneeuw', 'sneeuw'], [82, 'buien', 'regen'], [86, 'sneeuwbuien', 'sneeuw']])(
  'vertaalt weercode %i naar %s',
  (code, omschrijving, neerslag) => expect(meting(code)).toMatchObject({ omschrijving, neerslag }),
);

test('weet wanneer weer niet meer van nu is', () => {
  const weer = meting(0);
  expect(weerVanToen(weer, Date.parse('2026-12-26T12:40:00Z'))).toBeNull();
  expect(weerVanToen(weer, Date.parse('2026-12-26T14:00:00Z'))).toBe(weer.gemeten);
});
