import { describe, expect, it } from 'vitest';
import {
  antwoord, begin, bewaarGeheugen, getypt, ietsAnders, kiesGesprek, kiesPassend, laadGeheugen, leegGeheugen, leestijd,
  maakPersoon, onderbreek, onthoud,
  past, slotsVan, stop, typtijd, vulIn, weersoorten, type Aanbod, type Geheugen, type LosseZin, type Omgeving, type Persoon, type Stand,
} from '.';
import { gesprek } from './schrijf';

const FIETS = gesprek('fiets', { over: 'studie', titel: 'Fiets' }, {
  begin: ['verdrietig/kijken', 'Mijn fiets is stuk.', 'Het is {temperatuur} graden.', {
    'Wat is er?': 'wiel', 'Naar {bestemming}?': 'wiel', 'Jammer.': 'weg' }],
  wiel: ['neutraal', 'Het wiel.', { 'Maak het.': 'maak', 'Gooi weg.': 'weg' }],
  maak: ['blij', 'Doe ik.', { weerzien: 'Het wiel zit er weer in.' }],
  weg: ['verdrietig', 'Weg ermee.'],
});
const VERVOLG = gesprek('fiets-2', { over: 'studie', titel: 'Fiets later', als: { na: 'fiets' } }, {
  begin: ['blij', 'Nu is de bel stuk.', { 'Ring?': 'eind', 'Ting?': 'eind' }], eind: ['blij', 'Tring.'],
});
const SOEP = gesprek('soep', { over: 'dagelijks', titel: 'Soep', los: true }, {
  begin: ['neutraal', 'Soep of niet?', { 'Ja.': 'eind', 'Nee.': 'eind' }], eind: ['blij', 'Goed.'],
});
const LIJST = [FIETS, SOEP];
const NU: Omgeving = { moment: new Date('2026-03-10T11:00:00Z'), plek: 'perron', station: { code: 'DT', naam: 'Delft' } };
const NOOR: Persoon = { id: 'noor', leeftijd: 'jong', aard: 'nuchter' };
const eerste = () => 0;

function start(geheugen: Geheugen = leegGeheugen(), lijst = LIJST, persoon = NOOR): Stand {
  const aanbod = kiesGesprek(lijst, NU, persoon, geheugen, eerste);
  if (aanbod?.soort !== 'gesprek') throw new Error('geen gesprek');
  return begin(aanbod as Extract<Aanbod, { soort: 'gesprek' }>, NU, persoon);
}

describe('gesprek voeren', () => {
  it('laat zinnen en antwoorden weg waarvan de gegevens ontbreken', () => {
    const stand = start();
    expect(stand.bellen).toEqual(['Mijn fiets is stuk.']);
    expect(stand.keuzes.map(({ tekst }) => tekst)).toEqual(['Wat is er?', 'Jammer.']);
    expect(stand).toMatchObject({ gezicht: 'verdrietig', gebaar: 'kijken', klaar: null });
  });

  it('gaat verder op het antwoord en houdt bij wat er gezegd is', () => {
    const eind = antwoord(antwoord(start(), 0), 0);
    expect(eind).toMatchObject({ knoop: 'maak', klaar: 'einde', gezegd: ['Wat is er?', 'Maak het.'] });
    expect(eind.log.map(({ tekst }) => tekst)).toEqual(['Mijn fiets is stuk.', 'Wat is er?', 'Het wiel.', 'Maak het.', 'Doe ik.']);
    expect(antwoord(eind, 0)).toBe(eind);
    expect(antwoord(start(), 9).knoop).toBe('begin');
  });

  it('reageert eerst op het antwoord zelf, ook als de wegen samenkomen', () => {
    const thee = gesprek('thee', { over: 'dagelijks', titel: 'Thee' }, {
      begin: ['blij', 'Thee?', { 'Ja.': 'eind', 'Koffie.': ['eind', 'Koffie is op.'] }], eind: ['blij', 'Alsjeblieft.'],
    });
    const stand = start(leegGeheugen(), [thee]);
    expect(antwoord(stand, 0).bellen).toEqual(['Alsjeblieft.']);
    expect(antwoord(stand, 1).bellen).toEqual(['Koffie is op.', 'Alsjeblieft.']);
  });

  it('kan altijd netjes stoppen of onderbroken worden', () => {
    expect(stop(start(), eerste)).toMatchObject({ klaar: 'gestopt', keuzes: [], knoop: 'begin' });
    expect(onderbreek(start(), eerste)).toMatchObject({
      klaar: 'onderbroken', bellen: ['Daar is mijn trein. Die wacht niet. Volgende keer verder.'],
    });
  });

  it('wisselt van onderwerp, en rondt af als er niets meer is', () => {
    const ander = ietsAnders(start(), LIJST, NU, leegGeheugen(), eerste);
    expect(ander).toMatchObject({ gesprek: { id: 'soep' }, bellen: ['Iets anders? Goed.', 'Soep of niet?'] });
    expect(ietsAnders(ander, LIJST, NU, leegGeheugen(), eerste).klaar).toBe('gestopt');
  });
});

describe('wie en wanneer', () => {
  const kort = { begin: ['blij', 'Ja?', { 'Ja.': 'eind', 'Nee.': 'mis' }], eind: ['blij', 'Goed.'], mis: ['boos', 'Dan niet.'] } as const;
  const kies = (deel: ReturnType<typeof gesprek>, persoon = NOOR, geheugen = leegGeheugen()) =>
    kiesGesprek([deel], NU, persoon, geheugen, eerste)?.soort ?? null;

  it('laat personeel over het werk praten, ook na een eerder gesprek', () => {
    const fluit = gesprek('fluit', { over: 'treinen', titel: 'Fluit', rol: 'conducteur' }, kort);
    const conducteur = { ...NOOR, rol: 'conducteur' as const };
    expect([kies(fluit), kies(FIETS, conducteur), kies(fluit, conducteur)]).toEqual([null, null, 'gesprek']);
    const eerder = { ...start(leegGeheugen(), [fluit], conducteur), klaar: 'einde' as const };
    const dienst = gesprek('dienst', { over: 'treinen', titel: 'Dienst', rol: 'conducteur' }, kort);
    expect(kies(dienst, conducteur, onthoud(leegGeheugen(), eerder))).toBe('gesprek');
    expect(Array.from({ length: 200 }, (_, i) => maakPersoon(i, undefined, { rol: 'bus' })).filter(({ afstand }) => afstand)).toEqual([]);
  });

  it('kiest een gesprek over een kenmerk alleen bij wie je dat ziet', () => {
    const hond = gesprek('hond', { over: 'ov', titel: 'Hond', kenmerk: 'geleidehond' }, kort);
    expect([kies(hond), kies(hond, { ...NOOR, kenmerk: 'geleidehond' })]).toEqual([null, 'gesprek']);
  });

  it('kan een vervolg aan één bepaald einde hangen', () => {
    const later = gesprek('later', { over: 'ov', titel: 'Later', als: { na: 'kort/mis' } }, kort);
    const eerst = start(leegGeheugen(), [gesprek('kort', { over: 'ov', titel: 'Kort' }, kort)]);
    const na = (nummer: number) => kies(later, NOOR, onthoud(leegGeheugen(), antwoord(eerst, nummer)));
    expect([na(0), na(1)]).toEqual([null, 'gesprek']);
  });

  it('kent storm, uitval, de sirene en de jaarwisseling', () => {
    const op = (moment: string) => ({ ...NU, moment: new Date(moment) });
    expect(past({ uitval: true }, NU)).toBe(false);
    expect(past({ uitval: true }, { ...NU, uitval: true })).toBe(true);
    expect(past({ sirene: true }, op('2026-02-02T11:10:00Z'))).toBe(true);
    expect(past({ sirene: true }, op('2026-02-09T11:10:00Z'))).toBe(false);
    expect(past({ sirene: true }, op('2026-02-02T13:00:00Z'))).toBe(false);
    expect(past({ feest: 'oudjaar' }, op('2026-12-31T20:00:00Z'))).toBe(true);
    expect(past({ feest: 'nieuwjaar' }, op('2026-12-31T23:30:00Z'))).toBe(true);
    const wind = { omschrijving: 'Storm', neerslag: 'geen', sterkte: 0, temperatuur: 9, bewolking: 1, mist: false, wind: 20 } as const;
    expect(weersoorten(wind)).toEqual(['wind', 'storm']);
    expect(vulIn('Door {oorzaak}.', slotsVan({ ...NU, oorzaak: 'Een defecte trein' }))).toBe('Door een defecte trein.');
  });
});

describe('wat er net gebeurt', () => {
  const GEWOON: LosseZin = { tekst: 'Zo.' };
  const RIJ: LosseZin = { tekst: 'Wat een rij.', als: { gebeurt: 'rij' } };

  it('hoor je alleen als het echt te zien is', () => {
    expect(kiesPassend([RIJ], NU)).toBeNull();
    expect(kiesPassend([RIJ], { ...NU, gebeurt: ['bezet'] })).toBeNull();
    expect(kiesPassend([RIJ], { ...NU, gebeurt: ['bezet', 'rij'] })).toBe(RIJ);
  });

  it('gaat voor op gewone praatjes, maar niet eindeloos', () => {
    const nu = { ...NU, gebeurt: ['rij'] as const };
    expect(kiesPassend([GEWOON, RIJ], nu, [], eerste)).toBe(RIJ);
    expect(kiesPassend([GEWOON, RIJ], nu, [RIJ], eerste)).toBe(GEWOON);
  });

  it('laat elke winkelrol alleen over de eigen winkel praten', () => {
    const koffie = gesprek('beker', { over: 'werk', titel: 'Beker', rol: 'koffie' },
      { begin: ['blij', 'Koffie?', { 'Ja.': 'eind', 'Nee.': 'eind' }], eind: ['blij', 'Goed.'] });
    const bij = (rol: 'koffie' | 'kiosk' | 'supermarkt') =>
      kiesGesprek([koffie], NU, { ...NOOR, rol }, leegGeheugen(), eerste)
      ?.soort ?? null;
    expect([bij('koffie'), bij('kiosk'), bij('supermarkt')]).toEqual(['gesprek', null, null]);
  });
});

describe('geheugen', () => {
  it('gaat na een onderbreking verder waar je was', () => {
    const weg = onderbreek(antwoord(start(), 0), eerste);
    const verder = start(onthoud(leegGeheugen(), weg));
    expect(verder.knoop).toBe('wiel');
    expect(verder.bellen).toEqual(['Hé, jij! We waren nog niet klaar.', 'Het wiel.']);
  });

  it('komt terug op hoe het afliep, en begint dan aan iets nieuws', () => {
    const geheugen = onthoud(leegGeheugen(), antwoord(antwoord(start(), 0), 0));
    expect(start(geheugen).bellen).toEqual(['Het wiel zit er weer in.', 'Soep of niet?']);
    expect(start(geheugen, [...LIJST, VERVOLG]).gesprek.id).toBe('fiets-2');
  });

  it('haalt anders aan wat je zelf zei', () => {
    expect(start(onthoud(leegGeheugen(), antwoord(start(), 1))).bellen[0]).toBe('Hé, jou ken ik! Jij zei toen: "Jammer."');
  });

  it('overleeft opslaan, een oude versie, onzin en een volle opslag', () => {
    const bak = new Map<string, string>();
    const opslag = { getItem: (k: string) => bak.get(k) ?? null, setItem: (k: string, v: string) => void bak.set(k, v) };
    const geheugen = onthoud(leegGeheugen(), start(), 5);
    bewaarGeheugen(geheugen, opslag);
    expect(laadGeheugen(opslag)).toEqual(geheugen);
    for (const kapot of ['{', '{"versie":0}', '{"versie":1,"gehad":[],"mensen":{"a":3}}']) {
      expect(laadGeheugen({ ...opslag, getItem: () => kapot })).toEqual(leegGeheugen());
    }
    expect(() => bewaarGeheugen(geheugen, { ...opslag, setItem: () => { throw new Error('vol'); } })).not.toThrow();
  });

  it('blijft klein', () => {
    let geheugen = leegGeheugen();
    for (let i = 0; i < 80; i++) geheugen = onthoud(geheugen, { ...start(), persoon: { ...NOOR, id: `p${i}` } }, i);
    expect(Object.keys(geheugen.mensen)).toHaveLength(60);
    expect(geheugen.mensen.p79).toBeDefined();
  });
});

describe('wie wil praten', () => {
  it('laat mensen met rust, een koptelefoon of haast weigeren', () => {
    for (const afstand of ['rust', 'koptelefoon', 'haast'] as const) {
      expect(kiesGesprek(LIJST, NU, { ...NOOR, afstand }, leegGeheugen())?.soort).toBe('weigert');
    }
  });

  it('kiest eerst wat je nog niet hoorde', () => {
    expect(kiesGesprek(LIJST, NU, NOOR, { ...leegGeheugen(), gehad: ['fiets'] }, eerste)).toMatchObject({ gesprek: { id: 'soep' } });
    expect(kiesGesprek([], NU, NOOR, leegGeheugen())).toBeNull();
  });

  it('maakt van een nummer steeds dezelfde persoon, en niet steeds dezelfde aard', () => {
    expect(maakPersoon(7)).toEqual(maakPersoon(7));
    const mensen = Array.from({ length: 200 }, (_, i) => maakPersoon(i, 'oud'));
    expect(new Set(mensen.map(({ aard }) => aard)).size).toBe(7);
    const stil = mensen.filter(({ afstand }) => afstand).length;
    expect(stil).toBeGreaterThan(20);
    expect(stil).toBeLessThan(70);
  });
});

describe('omgeving', () => {
  const weer = {
    omschrijving: 'Lichte regen', neerslag: 'regen', sterkte: 0.2,
    temperatuur: 2.6, bewolking: 1, mist: false, wind: 12,
  } as const;

  it('vult alleen echte gegevens in', () => {
    expect(vulIn('Hier in {station}.', slotsVan(NU))).toBe('Hier in Delft.');
    expect(vulIn('Naar {bestemming}.', slotsVan(NU))).toBeNull();
    expect(slotsVan({ ...NU, weer, vertragingMin: 0 })).toEqual({ station: 'Delft', tijd: '12:00',
      weer: 'lichte regen', temperatuur: '3',
    });
  });

  it('herkent weer en tijd, ook over middernacht en nieuwjaar', () => {
    expect(weersoorten(weer)).toEqual(['regen', 'wind', 'koud']);
    expect(past({ uur: [22, 5] }, { ...NU, moment: new Date('2026-01-10T01:00:00Z') })).toBe(true);
    expect(past({ uur: [22, 5] }, NU)).toBe(false);
    expect(past({ maand: [11, 3] }, NU)).toBe(true);
    expect(past({ maand: [9, 12] }, NU)).toBe(false);
  });

  it('gaat er bij onbekende gegevens nooit van uit dat iets klopt', () => {
    for (const als of [{ vertraging: true }, { vertraging: false }, { weer: ['zon'] }, { drukte: ['druk'] }, { na: 'fiets' }] as const) {
      expect(past(als, NU)).toBe(false);
    }
    expect(past({ vertraging: true }, { ...NU, vertragingMin: 4 })).toBe(true);
  });
});

describe('tempo', () => {
  it('typt rustig, of zet alles er meteen neer', () => {
    expect(typtijd('a'.repeat(76), false)).toBe(2);
    expect(typtijd('hallo', true)).toBe(0);
    expect(getypt('Goedemorgen', 0.1, false)).toBe('Goe');
    expect(getypt('Goedemorgen', 0, true)).toBe('Goedemorgen');
    expect(leestijd('a'.repeat(140))).toBeGreaterThan(leestijd('Hoi'));
  });
});
