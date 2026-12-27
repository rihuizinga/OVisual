import { expect, test, vi } from 'vitest';
import { maakKlaarzetter, type Laadnieuws, type Laadstap, type Proef } from './klaarzetter';

function maakProef(af: Partial<Record<Laadstap, boolean>> = {}) {
  let klok = 0;
  const staat: Record<Laadstap, boolean> = { straten: false, huizen: false, mensen: false, weer: false, laatste: false, ...af };
  const proef = (stap: Laadstap, hoogstens: number, nodig = false): Proef => ({ af: () => staat[stap], hoogstens, nodig });
  const nieuws = vi.fn<(nieuws: Laadnieuws) => void>();
  const zetter = maakKlaarzetter({
    straten: proef('straten', 30, true), huizen: proef('huizen', 20), mensen: proef('mensen', 8), weer: proef('weer', 5),
    laatste: proef('laatste', 4),
  }, nieuws, () => klok);
  return {
    staat, nieuws, zetter,
    na(sec: number) {
      klok = sec;
      zetter.ververs();
    },
    laatste: () => nieuws.mock.lastCall?.[0],
  };
}

test('je mag er pas in als alles er staat, en het laatste stukje begint pas na de rest', () => {
  const { staat, na, zetter, laatste } = maakProef({ laatste: true, weer: true });
  na(1);
  expect(laatste()).toEqual({ klaar: ['weer'], later: [], vast: false });
  staat.straten = staat.mensen = true;
  na(2);
  expect(laatste()!.klaar).toEqual(['weer', 'straten', 'mensen']);
  expect(zetter.isAf()).toBe(false);
  staat.huizen = true;
  na(3);
  na(3.1);
  expect(zetter.isAf()).toBe(true);
  expect(laatste()).toEqual({ klaar: ['weer', 'straten', 'mensen', 'huizen', 'laatste'], later: [], vast: false });
});

test('wat niet per se hoeft, houdt je niet tegen als het te lang duurt', () => {
  const { na, zetter, laatste } = maakProef({ straten: true });
  na(1);
  na(21);
  expect(laatste()!.later).toEqual(['huizen', 'mensen', 'weer']);
  expect(zetter.isAf()).toBe(false);
  na(26);
  expect(zetter.isAf()).toBe(true);
});

test('zonder straten kies je zelf: verder wachten kan, en toch beginnen ook', () => {
  const { staat, na, zetter, laatste } = maakProef({ huizen: true, mensen: true, weer: true, laatste: true });
  na(29);
  expect(laatste()!.vast).toBe(false);
  na(31);
  expect(laatste()!.vast).toBe(true);
  na(90);
  expect(zetter.isAf()).toBe(false);
  // Komen ze toch nog, dan ga je gewoon door.
  staat.straten = true;
  na(91);
  expect(laatste()!.vast).toBe(false);
  na(92);
  expect(zetter.isAf()).toBe(true);

  const ander = maakProef({ huizen: true, mensen: true, weer: true, laatste: true });
  ander.na(31);
  ander.zetter.toch();
  ander.na(32);
  ander.na(33);
  expect(ander.zetter.isAf()).toBe(true);
  expect(ander.laatste()).toMatchObject({ later: ['straten'], vast: false });
});
