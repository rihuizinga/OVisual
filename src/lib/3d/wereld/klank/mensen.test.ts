import { expect, test, vi } from 'vitest';
import type { Klankmens } from '@/lib/3d/geluid/typen';
import type { Vloer } from '@/lib/3d/wereld/typen';
import { maakMensenklank } from './mensen';

type Mensen = Parameters<ReturnType<typeof maakMensenklank>['volgReizigers']>[0];
type Mens = ReturnType<Mensen>[number];

const mens = (nr: number, y = 0, extra: object = {}) => ({
  nr, houding: { x: nr, y, z: 0, hoek: 0, snelheid: 1.3 }, gezelschap: null, uiterlijk: { accessoires: { koffer: null } }, ...extra,
}) as unknown as Mens;

function opzet() {
  const geluid = { voetstap: vi.fn(), volgMensen: vi.fn<(wie: () => Iterable<Klankmens>) => () => void>(() => () => {}), zeg: vi.fn() };
  const klank = maakMensenklank(geluid, { vloerBij: () => ({ soort: 'hal' }) as Vloer }, () => ({ x: 0, y: 0, z: 0 }));
  return { geluid, klank };
}

test('alleen wie dichtbij en op jouw verdieping loopt hoor je lopen', () => {
  const { geluid, klank } = opzet();
  klank.stappen([mens(2), mens(3, -8), mens(40)]);
  expect(geluid.voetstap).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ plek: expect.objectContaining({ x: 2 }), vloer: 'hal' }),
  );
});

test('een groepje praat harder dan iemand alleen, en alleen een echte koffer rolt', () => {
  const { geluid, klank } = opzet();
  const samen = { leden: [{}, {}] };
  klank.volgReizigers(() => [
    mens(1), mens(2, 0, { gezelschap: samen, uiterlijk: { accessoires: { koffer: '#112233' } } }), mens(3, -8),
  ]);
  const [alleen, groep, ...rest] = [...geluid.volgMensen.mock.calls[0]![0]()];
  expect(rest).toEqual([]);
  expect(alleen).toMatchObject({ koffer: false, eigenVoeten: true });
  expect(groep).toMatchObject({ koffer: true, praat: 1 });
  expect(Number(alleen!.praat)).toBeLessThan(0.5);
});
