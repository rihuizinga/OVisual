import { expect, test } from 'vitest';
import station from '@/services/omgeving/kaarten/DT.json';
import type { Buitenspullen } from '../../omgeving/spullen';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie } from '../../spoor/wereld';
import { maakBusstelsel } from '../stelsel';
import { tramhaltes } from '../tram/halte';
import { BUSSTATION_DELFT } from './delft';
import { bushaltes, bushindernissen } from './indeling';

const plek = station.plattegrond.station;
const naar = maakProjectie(plek);
const spullen = station.spullen as unknown as Buitenspullen;
const opStraat = (['boom', 'lantaarn', 'afvalbak'] as const).flatMap((soort) => spullen[soort] ?? []).map(([lat, lng]) => naar([lat, lng]));
const delen = [
  { kaart: BUSSTATION_DELFT, stelsel: maakBusstelsel(BUSSTATION_DELFT.midden, BUSSTATION_DELFT.vooruit, plek) },
  ...tramhaltes(BUSSTATION_DELFT, plek),
];

/** Hoe ver een punt van de rand van een vlak ligt. */
function ver([px, pz]: Punt, vlak: readonly Punt[]): number {
  return Math.min(...vlak.map(([ax, az], i) => {
    const [bx, bz] = vlak[(i + 1) % vlak.length]!;
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(ax + t * dx - px, az + t * dz - pz);
  }));
}

test('geen paal, scherm of abri staat door een boom, lantaarn of afvalbak heen, en waar je wacht is ruimte', () => {
  for (const { kaart, stelsel } of delen) {
    for (const { vlak } of bushindernissen(kaart, stelsel)) {
      for (const punt of opStraat) expect(ver(punt, vlak), `${kaart.perrons[0]!.letter} ${punt.join()}`).toBeGreaterThan(0.15);
    }
    for (const { wacht, letter } of bushaltes(kaart, stelsel)) {
      for (const [x, z] of opStraat) expect(Math.hypot(x - wacht.x, z - wacht.z), letter).toBeGreaterThan(0.6);
    }
  }
});
