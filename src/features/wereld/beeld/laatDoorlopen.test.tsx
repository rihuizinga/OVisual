import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { laatDoorlopen, schermhoogte } from './laatDoorlopen';

const screen = { width: 393, height: 852 };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const Proef = () => <section ref={laatDoorlopen} />;

test('het beeld is zo hoog als het toestel, ook gekanteld', () => {
  expect(schermhoogte({ screen, innerWidth: 393, innerHeight: 690 })).toBe(852);
  expect(schermhoogte({ screen, innerWidth: 852, innerHeight: 340 })).toBe(393);
  // Naast een andere app is de hoogte van het toestel geen goede maat.
  expect(schermhoogte({ screen: { width: 1024, height: 1366 }, innerWidth: 500, innerHeight: 1300 })).toBe(0);
});

test('alleen Safari op een iPhone krijgt dit', () => {
  vi.stubGlobal('scrollTo', () => {});
  const { container, unmount } = render(<Proef />);
  expect(container.querySelector('section')!.dataset.doorlopend).toBeUndefined();
  unmount();
  vi.stubGlobal('CSS', { supports: (naam: string) => naam === '-webkit-touch-callout' });
  expect(render(<Proef />).container.querySelector('section')!.dataset.doorlopend).toBe('');
});
