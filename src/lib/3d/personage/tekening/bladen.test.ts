import { expect, test } from 'vitest';
import { DEEL } from '../vorm/stof';
import { BLAD, IN_EEN, VLAGGEN, zetMasker } from './bladen';

test('elk onderdeel is terug te lezen, ook wat niet in één getal past', () => {
  const getallen = new Float32Array(BLAD.breedte * 4 * 2);
  const k = (BLAD.breedte + BLAD.overig) * 4;
  getallen[k + 1] = 45;
  const delen = Object.values(DEEL).filter((deel) => deel > 0) as number[];
  const [even, alles] = [delen.filter((deel) => deel % 2 === 0), delen];
  for (const kies of [even, alles, []]) {
    zetMasker(getallen, 1, kies.reduce((som, deel) => som | (1 << deel), 0));
    // Zo leest de grafische kaart het ook.
    const heeft = (deel: number) => (deel < IN_EEN ? getallen[k]! >> deel : getallen[k + 1]! >> (deel - IN_EEN + VLAGGEN)) & 1;
    for (const deel of delen) expect(heeft(deel)).toBe(kies.includes(deel) ? 1 : 0);
    expect(getallen[k + 1]! % 2 ** VLAGGEN).toBe(45);
  }
});
