import { expect, test, vi } from 'vitest';
import type { Luisteraars } from '../bouw/luisteraars';
import { maakReis } from '../bouw/reis';
import { maakMeerijden } from '../halte/meerijden';
import { maakWereld } from './maakWereld';

vi.mock('../bouw/reis', () => ({ maakReis: vi.fn(() => { throw new Error('ver genoeg'); }) }));

// Zonder deze koppeling blijft elke trein staan zodra jij erin zit, en merkt geen andere test dat.
test('de wereld geeft de reis een echte trein om in mee te rijden', () => {
  expect(() => maakWereld(document.createElement('canvas'), {} as never, {} as Luisteraars)).toThrow('ver genoeg');
  expect(vi.mocked(maakReis).mock.calls[0]![2]).toBe(maakMeerijden);
});
