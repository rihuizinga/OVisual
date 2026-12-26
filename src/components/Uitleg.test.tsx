import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { BRON } from '@/lib/bronnen';
import { Uitleg } from './Uitleg';

afterEach(cleanup);

const OVER_WEER = /niet die van jou/;

test('vertelt bij het weer welke plek we meesturen', () => {
  render(<Uitleg titel="Meerijden" bronnen={[BRON.ns, BRON.weer]}>Tekst</Uitleg>);
  expect(screen.getByText(OVER_WEER)).toBeTruthy();
});

test('zwijgt over het weer op een scherm zonder weer', () => {
  render(<Uitleg titel="Deze kaart" bronnen={[BRON.osm]}>Tekst</Uitleg>);
  expect(screen.queryByText(OVER_WEER)).toBeNull();
});
