import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { maakEtappe, maakStop } from '@/lib/testdata';
import { ovService } from '@/services/ov/ovService';
import { EtappeKaart } from './EtappeKaart';
import { NuKaart } from './NuKaart';
import { OverstapKaart } from './OverstapKaart';

vi.mock('@/services/ov/ovService', () => ({
  ovService: { treinOpPerron: vi.fn(), treinstatus: async () => null, looproute: async () => null },
}));
afterEach(cleanup);

const etappe = maakEtappe(maakStop('Delft', '10:30'), maakStop('Utrecht', '11:30'));
const niets = vi.fn();
const toon = (perron: unknown) => {
  vi.mocked(ovService.treinOpPerron).mockResolvedValue({ perron } as never);
  render(
    <NuKaart
      fase={{ soort: 'vertrek', etappe, minuten: 40 }}
      onInstaphulp={niets} onRijdMee={niets} onWijzer={niets} onRoute={niets} onKaart={niets}
    />,
  );
};

test('belooft alleen een instapplek als die bekend is', async () => {
  toon({ voorzieningen: [], vakken: [] });
  expect(await screen.findByRole('button', { name: 'Waar kan ik het best instappen?' })).toBeTruthy();
  cleanup();
  toon(null);
  expect(await screen.findByRole('button', { name: 'Bekijk trein en perron' })).toBeTruthy();
});

test('houdt per trein één keuze in beeld, met de naam van de trein erbij', () => {
  const { container } = render(
    <EtappeKaart
      etappe={etappe} nu={Date.parse('2026-12-26T10:20:00Z')}
      onInstaphulp={niets} onVolg={niets} on3d={niets} onRijdMee={niets}
    />,
  );
  const meer = container.querySelector('details')!;
  expect(meer.open).toBe(false);
  expect(meer.querySelector('summary')!.textContent).toBe('Bekijk je trein, Intercity 1234');
  expect(meer.querySelectorAll('button')).toHaveLength(4);
});

test('zegt bij de overstap wat we niet weten over de lift', () => {
  const vorige = maakEtappe(maakStop('Delft', '09:00'), maakStop('Rotterdam', '10:00', { spoor: '3' }));
  const rit = maakEtappe(maakStop('Rotterdam', '10:20'), maakStop('Utrecht', '11:00'));
  render(<OverstapKaart deel={{ vorige, rit, loop: null }} zonderTrappen onPlattegrond={niets} on3d={niets} onKaart={niets} />);
  expect(screen.getByText('Of hier een lift is, weten we niet.')).toBeTruthy();
});
