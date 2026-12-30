import { act, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Omroepregel } from '@/lib/3d/geluid/omroep/omroeper';
import { Berichten } from './Berichten';

test('een bericht, de omroep en inchecken staan onder elkaar in één stapel, dus niets bedekt iets anders', () => {
  const lezers: ((regel: Omroepregel | null) => void)[] = [];
  const wereld = { bijOmroep: (lees: (typeof lezers)[number]) => {
    lezers.push(lees);
    return () => undefined;
  }, vaarzin: () => null };
  const stand = { wereld, bericht: 'De deur is dicht', inGesprek: false };
  const melding = { ingecheckt: false, doel: null, tegenover: false, leest: null };
  const { container, rerender } = render(<Berichten {...stand} melding={melding} />);
  rerender(<Berichten {...stand} melding={{ ...melding, ingecheckt: true }} />);
  act(() => lezers[0]!({ tekst: 'De trein naar Dordrecht komt binnen' } as Omroepregel));
  // De gids op de boot zwijgt; dat vak is leeg.
  const stapel = [...container.firstElementChild!.children].filter((deel) => deel.textContent);
  expect(stapel).toHaveLength(3);
  expect(stapel.map((deel) => deel.textContent)).toEqual([
    'De deur is dicht', expect.stringContaining('De trein naar Dordrecht'), expect.stringMatching(/ingecheckt/i),
  ]);
  expect(screen.getAllByRole('status')).toHaveLength(5);
  // Kijkt iemand je aan, dan valt er geen omroep over dat gezicht.
  rerender(<Berichten {...stand} melding={{ ...melding, tegenover: true, leest: null }} />);
  expect(screen.getByRole('button', { name: 'Omroep: tik om te lezen' })).toBeTruthy();
  rerender(<Berichten {...stand} melding={melding} inGesprek />);
  expect(screen.getByRole('button', { name: 'Omroep: tik om te lezen' })).toBeTruthy();
});
