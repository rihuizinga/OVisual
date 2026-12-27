import { describe, expect, it } from 'vitest';
import {
  antwoord, begin, kiesGesprek, leegGeheugen, onthoud, UITKOMSTEN, uitkomstVan, type Gebeurtenis, type Kenmerk, type Omgeving,
  type Persoon, type Stand,
} from '@/lib/gesprek';
import { laadGesprekken } from './index';
import { eindes } from './keuring';
import { voorbeeld } from './voorbeeld';

const HULP = ['kinderwagenTrap', 'wegvraag', 'verloren', 'zitplaats'] as const satisfies readonly Gebeurtenis[];
const lijst = await laadGesprekken();
const over = (zaak: Gebeurtenis) => lijst.filter(({ als }) => als?.gebeurt === zaak);
const iemand = (meer: Partial<Persoon> = {}): Persoon => ({ id: 'hulp', leeftijd: 'oud', aard: 'nuchter', ...meer });
const KENMERK: Partial<Record<Gebeurtenis, Kenmerk>> = { kinderwagenTrap: 'kinderwagen', wegvraag: 'toerist' };

/** Kiest steeds het antwoord dat het dichtst bij dit einde komt. */
function naar(stand: Stand, doel: string): Stand {
  const komtUit = (knoop: string): boolean =>
    knoop === doel || stand.gesprek.knopen[knoop]!.keuzes.some(({ naar: verder }) => komtUit(verder));
  let nu = stand;
  while (!nu.klaar) nu = antwoord(nu, nu.keuzes.findIndex((keuze) => komtUit(keuze.naar)));
  return nu;
}

describe('iemand helpen', () => {
  it.each(HULP)('%s: het gesprek gaat daarover, ook in de stad, en eindigt met wat jij doet', (zaak) => {
    const delen = over(zaak);
    expect(delen.length).toBeGreaterThanOrEqual(2);
    for (const deel of delen) {
      const einden = Object.keys(deel.knopen).filter((naam) => eindes(deel).includes(deel.knopen[naam]!));
      expect(einden.sort(), deel.id).toEqual([...UITKOMSTEN[zaak]].sort());
    }
    for (const plek of ['hal', 'stad'] as const) {
      const nu: Omgeving = { ...voorbeeld({ plek: [plek], station: ['DT'], gebeurt: zaak }), houding: 'staat' };
      const kenmerk = KENMERK[zaak];
      const aanbod = kiesGesprek(lijst, nu, iemand(kenmerk && { kenmerk }), leegGeheugen(), () => 0);
      expect(aanbod?.soort === 'gesprek' && delen.includes(aanbod.gesprek)).toBe(true);
    }
  });

  it('gebruikt de namen van uitkomsten nergens anders voor', () => {
    const namen: readonly string[] = HULP.flatMap((zaak) => [...UITKOMSTEN[zaak]]);
    const elders = lijst.filter(({ als }) => !als?.gebeurt || !(als.gebeurt in UITKOMSTEN));
    const fout = elders.flatMap((deel) => Object.entries(deel.knopen)
      .filter(([naam, { keuzes }]) => keuzes.length === 0 && namen.includes(naam)).map(([naam]) => `${deel.id}/${naam}`));
    expect(fout).toEqual([]);
  });

  it.each([['weg-scheve-kerk', 'weg-weer-bij-verkeerde-kerk'], ['weg-graf-van-de-prins', 'weg-weer-prins-niet-thuis']] as const)(
    '%s: wie je verkeerd wees, komt daarop terug, en anders niet', (eerst, later) => {
      const toerist = iemand({ kenmerk: 'toerist' });
      const gesprek = lijst.find(({ id }) => id === eerst)!;
      const straat: Omgeving = { ...voorbeeld({ plek: ['stad'], station: ['DT'] }), houding: 'loopt' };
      for (const hoe of ['goed', 'fout'] as const) {
        const klaar = naar(begin({ soort: 'gesprek', gesprek, vanaf: 'begin', inleiding: [] }, straat, toerist), hoe);
        expect(uitkomstVan(klaar)).toBe(hoe);
        const aanbod = kiesGesprek(lijst, straat, toerist, onthoud(leegGeheugen(), klaar), () => 0);
        expect(aanbod?.soort === 'gesprek' && aanbod.gesprek.id === later).toBe(hoe === 'fout');
      }
    });

  it('begint kort als iemand zelf naar je toe komt, want dat staat in een wolkje', () => {
    const komt = lijst.filter(({ als }) => als?.gebeurt && als.gebeurt in UITKOMSTEN);
    expect(komt.filter(({ knopen }) => knopen.begin!.zegt[0]!.length > 60).map(({ id }) => id)).toEqual([]);
  });

  it('zegt alleen dat je zit als je ook zit', () => {
    const zegtZit = /\b(jij|je) zit (er|nog|op)\b/i;
    const zit = lijst.filter(({ als, knopen }) => !als?.speler && knopen.begin!.zegt.some((zin) => zegtZit.test(zin)));
    expect(zit.map(({ id }) => id)).toEqual([]);
  });
});
