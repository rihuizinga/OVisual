import { expect, test } from 'vitest';
import { dichtstOpLijn, type Punt } from '@/lib/3d/spoor/spoorpad';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import { meetKaart } from '@/lib/3d/station/algemeen/meetKaart';
import { laadKaart } from '@/lib/3d/station/algemeen/proef/laad';
import { zoekSpoor } from './treinplek';

test('in Den Haag Centraal staat je trein langs het perron van zijn eigen spoor', () => {
  const { plattegrond } = laadKaart('GVC');
  const naar = maakProjectie(plattegrond.station);
  const { perrons, treinsporen } = meetKaart(plattegrond)!;
  for (const nummer of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']) {
    const { pad, begin } = zoekSpoor(plattegrond, nummer, treinsporen, naar);
    expect(pad, nummer).not.toBeNull();
    const hier: Punt = [begin.x, begin.z];
    // Het pad begint op een echt spoor, en van alle perrons ligt dat van dit spoor er het dichtst bij.
    expect(Math.min(...treinsporen.map((lijn) => dichtstOpLijn(lijn, hier).afstand)), nummer).toBeLessThan(0.5);
    const verte = (rand: readonly Punt[]) => dichtstOpLijn([...rand, rand[0]!], hier).afstand;
    const [dichtst] = perrons.map((perron) => ({ perron, ver: verte(perron.vloer.vlak) })).toSorted((a, b) => a.ver - b.ver);
    expect(dichtst!.perron.sporen, nummer).toContain(nummer);
  }
});
