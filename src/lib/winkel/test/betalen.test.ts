import { describe, expect, it, vi } from 'vitest';
import { BETAALTIJD_SEC } from '../kassa';
import { drukOp, meldGekocht, rekenAfBijPersoneel, schermbeeld } from '../scherm';
import { maakTas } from '../tas';
import { BALIE } from '../winkelstaat';
import { maakStaat, VAKKEN } from './hulp';

const IK = 'ik';
const BETAAL = ['begin', 'scan', 'verder', 'tas-nee', 'pas'];

describe('eerlijk betalen', () => {
  it('rekent iets nooit bij twee kassa\'s af', () => {
    const bijGekocht = vi.fn();
    const staat = maakStaat({ bijGekocht });
    const [een, twee] = [staat.kassas[0]!, staat.kassas[1]!];
    staat.pak(IK, 'v-chips');
    drukOp(staat, een, IK, 'begin');
    drukOp(staat, een, IK, 'scan');
    expect(drukOp(staat, twee, IK, 'begin')).toBe(true);
    expect(een.stand()).toMatchObject({ fase: 'welkom', wie: null, regels: [] });
    for (const knop of BETAAL.slice(1)) expect(drukOp(staat, twee, IK, knop)).toBe(true);
    expect(schermbeeld(staat, een, IK).knoppen).toEqual([]);
    expect(drukOp(staat, een, IK, 'begin')).toBe(false);
    staat.tik(BETAALTIJD_SEC);
    expect(bijGekocht).toHaveBeenCalledTimes(1);
  });

  it('laat je eigen kassa staan als een andere bezet is', () => {
    const staat = maakStaat();
    const [een, twee] = [staat.kassas[0]!, staat.kassas[1]!];
    staat.pak(IK, 'v-chips');
    drukOp(staat, een, IK, 'begin');
    twee.reserveer('ander');
    expect(drukOp(staat, twee, IK, 'begin')).toBe(false);
    expect(een.stand().fase).toBe('scannen');
  });

  it('noemt speelgeld ook terwijl je betaalt', () => {
    const staat = maakStaat();
    staat.pak(IK, 'v-chips');
    BETAAL.forEach((knop) => drukOp(staat, staat.kassas[0]!, IK, knop));
    const { titel, uitleg } = schermbeeld(staat, staat.kassas[0]!, IK);
    expect(titel).toBe('Houd je pas bij de lezer');
    expect(uitleg).toMatch(/speelgeld/i);
  });
});

describe('een volle tas', () => {
  it('zegt het voor je betaalt', () => {
    const tas = maakTas();
    tas.stop(...Array.from({ length: 24 }, () => 'appel'));
    const staat = maakStaat({ tasruimte: tas.ruimte });
    const kassa = staat.kassas[0]!;
    staat.pak(IK, 'v-chips');
    BETAAL.slice(0, -1).forEach((knop) => drukOp(staat, kassa, IK, knop));
    expect(schermbeeld(staat, kassa, IK)).toMatchObject({ titel: 'Je tas is vol', knoppen: [{ id: 'terug' }] });
    expect(drukOp(staat, kassa, IK, 'pas')).toBe(false);
    for (let hap = 0; hap < 20 && tas.ruimte() === 0; hap++) tas.neemHap(tas.inhoud().dingen[0]!.id);
    expect(drukOp(staat, kassa, IK, 'pas')).toBe(true);
  });

  it('telt mee wat al betaald is maar nog klaarstaat', () => {
    const staat = maakStaat({ tasruimte: () => 1 });
    const kassa = staat.kassas[0]!;
    staat.neemAan(IK, 'cappuccino', BALIE);
    rekenAfBijPersoneel(staat, kassa, IK);
    drukOp(staat, kassa, IK, 'pas');
    staat.tik(BETAALTIJD_SEC);
    expect(staat.past(IK, 1)).toBe(false);
  });

  it('verkoopt niets uit de muur dat er niet bij past', () => {
    const bijGekocht = vi.fn();
    const staat = maakStaat({ vakken: [{ ...VAKKEN[3]!, luik: true }], tasruimte: () => 0, bijGekocht });
    expect(staat.pak(IK, 'v-chips')).toBe('vol');
    expect(bijGekocht).not.toHaveBeenCalled();
    expect(staat.voorraad.aantal('v-chips')).toBe(4);
  });

  it('raakt nooit iets kwijt wat al betaald is', () => {
    const tas = maakTas();
    tas.stop('krant', ...Array.from({ length: 24 }, () => 'appel'));
    expect(tas.inhoud().dingen).toHaveLength(25);
    expect(tas.ruimte()).toBe(0);
  });
});

it('zegt na het betalen waar je spullen zijn', () => {
  const bon = { nummer: 1, producten: [], bedrag: { spullen: 0, statiegeld: 0, tas: 0, totaal: 0 }, betaald: 'pas' } as const;
  expect(meldGekocht(['cola'], bon)).toBe('Betaald met speelgeld. In je tas: cola.');
  expect(meldGekocht(['cola', 'appel'], bon)).toBe('Betaald met speelgeld. Alles zit in je tas.');
  expect(meldGekocht([], { ...bon, producten: ['oude-kaas', 'koffie'] })).toBe('Betaald met speelgeld. Je bestelling wordt gemaakt.');
  // Kaas maak je niet, die pak je in.
  expect(meldGekocht([], { ...bon, producten: ['oude-kaas'] })).toBe('Betaald met speelgeld. Je bestelling wordt ingepakt.');
  expect(meldGekocht(['cappuccino'], null)).toBe('In je tas: cappuccino.');
});
