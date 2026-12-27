import { expect, test } from 'vitest';
import kaart from '@/services/omgeving/kaarten/DT.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { pakUit } from '@/lib/wegen/inpakken';
import { leesKaart } from '../../straat/kaart/leesKaart';
import { maakZoeker } from '../../straat/kaart/zoekGrond';
import { naarHoek } from './kies';
import { kiesParkranden, parkzitjes, PARKRAND } from './park';

const bestand = kaart as unknown as Kaartbestand;
const grond = pakUit(bestand.grond);
const midden = bestand.plattegrond.station;
const delen = leesKaart([...grond.wegdelen, ...grond.terrein], midden);
const hoek = naarHoek(midden);
const randen = kiesParkranden(delen, hoek);

const zoek = maakZoeker(delen.filter(({ ringen }) => ringen[0]));
const isGroen = (soort?: string) => soort === 'gras' || soort === 'beplanting';

test('de zitranden in het park liggen op de smalle strook tussen het pad en het groen', () => {
  expect(randen.length).toBeGreaterThan(8);
  for (const { buiten, binnen } of randen) {
    expect(buiten.length).toBeLessThanOrEqual(PARKRAND.lang + 7);
    buiten.forEach(([x, z], i) => {
      const [bx, bz] = binnen[i]!;
      const op = (ver: number) => zoek([x + (bx - x) * ver, z + (bz - z) * ver]);
      expect(op(0.5)?.soort, `${x} ${z}`).toBe('stoeprand');
      expect(isGroen(op(-0.6)?.soort), `${x} ${z}`).toBe(false);
    });
  }
});

test('wie op een rand zit, heeft de voeten op het pad', () => {
  const zitjes = parkzitjes(randen, hoek);
  expect(zitjes.filter(({ id }) => id.startsWith('parkbank'))).toHaveLength(6);
  expect(new Set(zitjes.map(({ id }) => id)).size).toBe(zitjes.length);
  for (const { id, x, z, hoek: kijkt } of zitjes) {
    const voor = zoek([x + Math.sin(kijkt) * 0.7, z - Math.cos(kijkt) * 0.7]);
    expect(voor && voor.peil === 'hoog' && !isGroen(voor.soort), id).toBe(true);
  }
});
