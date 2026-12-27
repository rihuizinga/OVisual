import { describe, expect, it } from 'vitest';
import { maakKlant, volgendeWinkelstap } from '../mensen/klant';
import { maakMedewerker, volgendePersoneelsstap } from '../mensen/personeel';
import { maakRuimte, maakStaat, speelNa, VAKKEN, vastToeval } from './hulp';

describe('klanten', () => {
  it('komen met dertig tegelijk allemaal weer buiten', () => {
    const winkel = maakRuimte();
    const { over, meestSamen, tijd } = speelNa(winkel, 30, { tussen: 2, personeel: 2, seconden: 1800 });
    expect(over).toBe(0);
    expect(meestSamen).toBeGreaterThan(8);
    expect(tijd).toBeLessThan(1200);
    expect(winkel.staat.rij.lengte()).toBe(0);
  });

  it('lopen ook niet vast zonder personeel en met lege schappen', () => {
    expect(speelNa(maakRuimte(), 30, { tussen: 1, seconden: 1800 }).over).toBe(0);
  });

  it('laten de kassa vrij waar jij nog voor staat, en rekenen allemaal bij de andere af', () => {
    const winkel = maakRuimte();
    winkel.staat.versperd = 0;
    expect(speelNa(winkel, 12, { tussen: 6, personeel: 1, seconden: 1800 }).over).toBe(0);
    const [mijn, andere] = winkel.staat.kassas;
    expect(mijn!.versie).toBe(0);
    expect(andere!.versie).toBeGreaterThan(0);
  });

  it('halen koffie aan de balie', () => {
    const staat = maakStaat({ poort: false, kassas: ['k1'] });
    const winkel = maakRuimte({ zelfscan: false, kaart: ['koffie', 'latte'], vakken: [], staat });
    winkel.plekken.poort = null;
    expect(speelNa(winkel, 12, { tussen: 6, personeel: 1, seconden: 1800 }).over).toBe(0);
    expect(staat.bereiding.klaar()).toHaveLength(0);
  });

  it('staan nooit met twee op dezelfde plek in de rij', () => {
    const { staat } = maakRuimte();
    expect(['a', 'b', 'c', 'd', 'e'].map((wie) => staat.rij.sluitAan(wie))).toEqual([0, 1, 2, 3, null]);
    staat.rij.verlaat('b');
    expect(['a', 'c', 'd', 'e'].map((wie) => staat.rij.sluitAan(wie))).toEqual([0, 1, 2, 3]);
  });

  it('gaan niet staan waar jij staat', () => {
    const winkel = maakRuimte({ vakken: [{ ...VAKKEN[3]!, sta: { x: 0, y: 0, z: 0, hoek: 0 } }] });
    winkel.staat.plaatsen.zet('ik', { x: 0.2, z: 0 });
    const klant = maakKlant('k', vastToeval());
    volgendeWinkelstap(klant, winkel);
    expect(volgendeWinkelstap(klant, winkel).naam).toBe('even wachten');
    winkel.staat.plaatsen.los('ik');
    expect(volgendeWinkelstap(klant, winkel).naam).toBe('kiezen');
  });
});

describe('personeel', () => {
  it('helpt eerst en vult daarna bij', () => {
    const winkel = maakRuimte();
    const { staat } = winkel;
    staat.openDeur('d2');
    staat.pak('ik', 'v-kaas');
    staat.vraagHulp('ik');
    const medewerker = maakMedewerker('m', 0, vastToeval());
    const namen = Array.from({ length: 5 }, () => {
      const stap = volgendePersoneelsstap(medewerker, winkel);
      stap.doe?.();
      return stap.naam;
    });
    expect(namen[0]).toBe('helpen');
    expect(staat.dingen('ik')).toHaveLength(0);
    staat.openDeur('d2');
    staat.pak('ik', 'v-kaas');
    const daarna = Array.from({ length: 3 }, () => {
      const stap = volgendePersoneelsstap(medewerker, winkel);
      stap.doe?.();
      return stap.naam;
    });
    expect(daarna).toEqual(['nieuwe spullen halen', 'deur openen', 'bijvullen']);
    expect(staat.voorraad.aantal('v-kaas')).toBe(2);
  });
});
