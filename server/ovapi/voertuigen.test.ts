// @vitest-environment node
import bindings from 'gtfs-realtime-bindings';
import { expect, test } from 'vitest';
import { vertaalFeed } from './voertuigen.ts';

const { FeedMessage } = bindings.transit_realtime;
const nu = 1_798_238_000_000;

test('vertaalt posities en slaat voertuigen zonder of met oude positie over', () => {
  const voertuig = (id: string, extra: object) => ({ id, vehicle: { timestamp: nu / 1000 - 10, currentStatus: 1, ...extra } });
  const position = { latitude: 51.5, longitude: 4.5 };
  const feed = FeedMessage.encode(FeedMessage.create({
    header: { gtfsRealtimeVersion: '2.0' },
    entity: [
      voertuig('2026-12-25:RET:M007:1', { position }),
      voertuig('2026-12-25:HTM:9:2', { position, currentStatus: 2 }),
      voertuig('2026-12-25:GVB:51:3', {}),
      voertuig('2026-12-25:GVB:17:4', { position, timestamp: nu / 1000 - 900 }),
    ],
  })).finish();
  expect(vertaalFeed(feed, nu).map(({ nummer, soort, bijHalte }) => [nummer, soort, bijHalte])).toEqual([
    ['M007', 'metro', true],
    ['9', 'bus of tram', false],
  ]);
});
