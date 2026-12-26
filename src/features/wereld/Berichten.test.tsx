import { act, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Omroepregel } from '@/lib/3d/geluid/omroep/omroeper';
import { Berichten } from './Berichten';

test('een bericht, de omroep en inchecken staan onder elkaar in één stapel, dus niets bedekt iets anders', () => {
  const lezers: ((regel: Omroepregel | null) => void)[] = [];
  const wereld = { bijOmroep: (lees: (typeof lezers)[number]) => {
    lezers.push(lees);
    return () => undefined;
  } };
  const stand = { wereld, bericht: 'De deur is dicht', onderDoel: false };
  const { container, rerender } = render(<Berichten {...stand} ingecheckt={false} />);
  rerender(<Berichten {...stand} ingecheckt />);
  act(() => lezers[0]!({ tekst: 'De trein naar Dordrecht komt binnen' } as Omroepregel));
  const stapel = container.firstElementChild!;
  expect(stapel.children).toHaveLength(3);
  expect([...stapel.children].map((deel) => deel.textContent)).toEqual([
    'De deur is dicht', expect.stringContaining('De trein naar Dordrecht'), expect.stringMatching(/ingecheckt/i),
  ]);
  expect(screen.getAllByRole('status')).toHaveLength(3);
});
