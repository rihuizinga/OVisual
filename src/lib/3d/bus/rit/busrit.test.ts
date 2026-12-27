import { expect, test } from 'vitest';
import { STADSBUS } from '../soort/stadsbus';
import { TRAM } from '../tram/soort';
import { maakBusweg } from '../weg/busweg';
import { maakSnelheidskaart } from '../weg/snelheid';
import { maakBusrit, type Omstandigheid } from './busrit';

const weg = maakBusweg([[0, 0], [0, -200], [0, -400]], [[0, -150], [0, -300]], 0, STADSBUS.neus);
const kaart = maakSnelheidskaart(weg);
const NU = Date.parse('2026-12-28T10:00:00Z');
const SEC = 0.1;

function rijd(vertrekOver: number, duur: number, om: (t: number, langs: number) => Partial<Omstandigheid> = () => ({}), soort = STADSBUS) {
  const vertrek = NU + vertrekOver * 1000;
  const [gehoord, spoor]: [string[], { t: number; langs: number; snel: number; deuren: number; kniel: number; fase: string }[]] = [[], []];
  const rit = maakBusrit(weg, kaart, soort, vertrek, NU, (wat) => gehoord.push(wat));
  for (let t = 0; t < duur; t += SEC) {
    rit.stap(SEC, NU + t * 1000, { vertrek, ruimte: Infinity, inDeur: false, wacht: false, ...om(t, rit.stand.langs) });
    spoor.push({ t, ...rit.stand });
  }
  return { rit, spoor, gehoord };
}

test('hij komt aanrijden, opent, en gaat niet te vroeg weg', () => {
  const { spoor, gehoord } = rijd(75, 90);
  expect(spoor[0]!.langs).toBeGreaterThanOrEqual(STADSBUS.begin);
  const open = spoor.find(({ deuren }) => deuren === 1)!;
  expect(open.t).toBeLessThan(45);
  expect(open.langs).toBeCloseTo(weg.stops[0]!, 1);
  const weer = spoor.find(({ t, fase }) => t > open.t && fase === 'rijdt')!;
  expect(weer.t).toBeGreaterThanOrEqual(75);
  expect(weer.t).toBeLessThan(80);
  expect(gehoord).toEqual(['knielt', 'deur', 'deur']);
});

test('rijden doet hij alleen met de deuren dicht en recht op zijn wielen', () => {
  const { spoor } = rijd(50, 200);
  expect(spoor.filter(({ snel, deuren, kniel }) => snel > 0 && (deuren > 0 || kniel > 0))).toEqual([]);
  expect(spoor.at(-1)!.fase).toBe('klaar');
});

test('hij wacht op wie in de deur staat of nog moet uitstappen', () => {
  for (const reden of [{ inDeur: true }, { wacht: true }]) {
    const { spoor } = rijd(20, 80, (t) => (t < 60 ? reden : {}));
    expect(spoor.filter(({ t, fase }) => t < 60 && fase === 'rijdt')).toEqual([]);
    expect(spoor.at(-1)!.langs).toBeGreaterThan(weg.stops[0]!);
  }
});

test('voor iemand op de weg stopt hij op tijd', () => {
  const { spoor } = rijd(0, 60, (_, langs) => ({ ruimte: langs > 175 ? 190 - langs : Infinity }));
  expect(spoor.at(-1)!.langs).toBeLessThan(189);
  expect(spoor.at(-1)!.snel).toBeLessThan(0.2);
});

test('duurt een beeld nul seconden, dan blijft alles een gewoon getal, ook bij een tram die niet knielt', () => {
  for (const soort of [STADSBUS, TRAM]) {
    const rit = maakBusrit(weg, kaart, soort, NU, NU, () => {});
    const om = { vertrek: NU + 60_000, ruimte: Infinity, inDeur: false, wacht: false };
    for (const sec of [0, 0.05, 0]) rit.stap(sec, NU, om);
    expect(rit.stand.kniel).toBe(1);
  }
});
