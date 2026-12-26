// @vitest-environment node
import { expect, test } from 'vitest';
import { omDeBeurt } from './omDeBeurt.ts';

test('laat nooit meer taken tegelijk lopen dan mag, ook niet als er een mislukt', async () => {
  const beurt = omDeBeurt(2);
  let [bezig, meeste] = [0, 0];
  const taak = (nummer: number) => beurt(async () => {
    meeste = Math.max(meeste, ++bezig);
    await new Promise((klaar) => setTimeout(klaar, 2));
    bezig--;
    if (nummer === 1) throw new Error('mislukt');
    return nummer;
  });
  const uit = await Promise.allSettled([0, 1, 2, 3, 4, 5].map(taak));
  expect(uit.map(({ status }) => status === 'fulfilled')).toEqual([true, false, true, true, true, true]);
  expect(meeste).toBe(2);
});
