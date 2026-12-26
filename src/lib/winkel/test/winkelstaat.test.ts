import { describe, expect, it, vi } from 'vitest';
import { euro, rekenUit } from '../geld';
import { BETAALTIJD_SEC } from '../kassa';
import { PRODUCTEN } from '../producten';
import { drukOp, rekenAfBijPersoneel, schermbeeld } from '../scherm';
import { BALIE } from '../winkelstaat';
import { maakStaat, VAKKEN } from './hulp';

const IK = 'ik';

function metSpullen(...vakken: string[]) {
  const gekocht = vi.fn();
  const staat = maakStaat({ bijGekocht: gekocht });
  staat.pakMandje(IK);
  staat.openDeur('d1');
  staat.openDeur('d2');
  vakken.forEach((vak) => expect(staat.pak(IK, vak)).toBe('gepakt'));
  return { staat, kassa: staat.kassas[0]!, gekocht };
}

describe('producten', () => {
  it('hebben elk een eigen id, een prijs en geen alcohol of tabak', () => {
    expect(new Set(PRODUCTEN.map(({ id }) => id)).size).toBe(PRODUCTEN.length);
    expect(PRODUCTEN.length).toBeGreaterThanOrEqual(50);
    expect(PRODUCTEN.every(({ prijs, happen }) => prijs > 0 && happen > 0)).toBe(true);
    expect(PRODUCTEN.map(({ naam }) => naam).join()).not.toMatch(/bier|wijn|sigaret|tabak|vape/i);
  });
});

describe('boodschappen doen', () => {
  it('gaat van koeling tot poortje', () => {
    const { staat, kassa, gekocht } = metSpullen('v-cola', 'v-kaas');
    for (const knop of ['begin', 'scan', 'scan', 'verder', 'tas-nee', 'pas']) {
      expect(schermbeeld(staat, kassa, IK).knoppen.map(({ id }) => id)).toContain(knop);
      expect(drukOp(staat, kassa, IK, knop)).toBe(true);
    }
    expect(gekocht).not.toHaveBeenCalled();
    staat.tik(BETAALTIJD_SEC);
    expect(gekocht).toHaveBeenCalledWith(IK, expect.objectContaining({ betaald: 'pas' }), ['colablik', 'broodje-kaas']);
    expect(staat.bon(IK)?.bedrag).toEqual({ spullen: 494, statiegeld: 15, tas: 0, totaal: 509 });
    expect(staat.poortOpen()).toBe(false);
    expect(staat.scanBon(IK)).toBe('bon in kassa');
    expect(staat.pakBon(IK)).toBe(true);
    expect(staat.scanBon(IK)).toBe('open');
    expect(staat.poortOpen()).toBe(true);
    staat.tik(10);
    expect(staat.poortOpen()).toBe(false);
  });

  it('zegt dat het speelgeld is', () => {
    const { staat, kassa } = metSpullen('v-cola');
    expect(schermbeeld(staat, kassa, IK).uitleg).toMatch(/speelgeld/i);
  });

  it('houdt een dichte koeling dicht en laat hem vanzelf dichtvallen', () => {
    const staat = maakStaat();
    expect(staat.pak(IK, 'v-cola')).toBe('deur dicht');
    staat.openDeur('d1');
    staat.tik(1);
    expect(staat.deuren.stand('d1')).toBe(1);
    expect(staat.deuren.damp('d1')).toBe(1);
    for (let i = 0; i < 100; i++) staat.tik(0.1);
    expect(staat.deuren.stand('d1')).toBe(0);
    expect(staat.deuren.damp('d1')).toBeLessThan(1);
    expect(staat.pak(IK, 'v-cola')).toBe('deur dicht');
  });

  it('legt iets terug, ook als het al gescand is', () => {
    const { staat, kassa } = metSpullen('v-cola', 'v-water');
    drukOp(staat, kassa, IK, 'begin');
    drukOp(staat, kassa, IK, 'scan');
    expect(staat.voorraad.aantal('v-cola')).toBe(5);
    expect(staat.legTerug(IK, staat.dingen(IK)[0]!.id)).toBe(true);
    expect(staat.voorraad.aantal('v-cola')).toBe(6);
    expect(kassa.stand().regels).toHaveLength(0);
    expect(staat.dingen(IK)).toHaveLength(1);
  });

  it('heeft een leeg schap tot het personeel bijvult', () => {
    const { staat } = metSpullen('v-kaas', 'v-kaas');
    expect(staat.pak(IK, 'v-kaas')).toBe('leeg');
    expect(staat.voorraad.leegste()).toBe('v-kaas');
    expect(staat.voorraad.vulBij('v-kaas', 5)).toBe(2);
    expect(staat.pak(IK, 'v-kaas')).toBe('gepakt');
  });

  it('past maar zes in het mandje en twee in je handen', () => {
    const staat = maakStaat();
    const pak = () => staat.pak(IK, 'v-appel');
    expect([pak(), pak(), pak()]).toEqual(['gepakt', 'gepakt', 'vol']);
    staat.pakMandje(IK);
    expect([pak(), pak(), pak()]).toEqual(['gepakt', 'gepakt', 'gepakt']);
    expect(staat.pak(IK, 'v-chips')).toBe('gepakt');
    expect(staat.pak(IK, 'v-chips')).toBe('vol');
    expect(staat.voorraad.aantal('v-chips')).toBe(3);
    expect(staat.zetMandjeWeg(IK)).toBe(false);
  });

  it('houdt het poortje dicht zonder betalen, tot het personeel helpt', () => {
    const { staat } = metSpullen('v-cola');
    expect(staat.scanBon(IK)).toBe('niet betaald');
    expect(staat.poortOpen()).toBe(false);
    staat.vraagHulp(IK);
    expect(staat.hulpNodig()).toBe(IK);
    expect(staat.help(IK)).toBe(1);
    expect(staat.hulpNodig()).toBeNull();
    expect(staat.voorraad.aantal('v-cola')).toBe(6);
    expect(staat.scanBon(IK)).toBe('open');
  });
});

describe('kassa', () => {
  it('rekent statiegeld per flesje en blikje', () => {
    expect(rekenUit(['colablik', 'water', 'smoothie-mango'])).toEqual({ spullen: 643, statiegeld: 30, tas: 0, totaal: 673 });
    expect(rekenUit(['appel'], true).totaal).toBe(130);
    expect(euro(1309)).toBe('€ 13,09');
  });

  it('gaat pas verder als alles gescand is en is van één klant tegelijk', () => {
    const { staat, kassa } = metSpullen('v-cola', 'v-cola');
    drukOp(staat, kassa, IK, 'begin');
    drukOp(staat, kassa, IK, 'scan');
    expect(drukOp(staat, kassa, IK, 'verder')).toBe(false);
    expect(drukOp(staat, kassa, 'ander', 'begin')).toBe(false);
    expect(schermbeeld(staat, kassa, 'ander').knoppen).toHaveLength(0);
    drukOp(staat, kassa, IK, 'scan');
    expect(schermbeeld(staat, kassa, IK).regels).toEqual([
      { tekst: '2 × blikje cola', bedrag: '€ 3,38' }, { tekst: 'Statiegeld (2 ×)', bedrag: '€ 0,30' },
    ]);
  });

  it('komt vanzelf weer vrij als iemand wegloopt', () => {
    const { staat, kassa } = metSpullen('v-cola');
    drukOp(staat, kassa, IK, 'begin');
    staat.tik(61);
    expect(kassa.vrij('ander')).toBe(true);
    expect(staat.dingen(IK)).toHaveLength(1);
  });

  it('maakt wat je aan de balie bestelt pas na het betalen', () => {
    const gekocht = vi.fn();
    const staat = maakStaat({ vakken: VAKKEN, bijGekocht: gekocht });
    staat.neemAan(IK, 'cappuccino', BALIE);
    expect(rekenAfBijPersoneel(staat, staat.kassas[0]!, IK)).toBe(true);
    expect(staat.bereiding.nu()).toBeNull();
    drukOp(staat, staat.kassas[0]!, IK, 'telefoon');
    staat.tik(BETAALTIJD_SEC);
    expect(gekocht).toHaveBeenCalledWith(IK, expect.anything(), []);
    const stappen = new Set<string>();
    for (let i = 0; i < 200 && staat.bereiding.wacht(IK); i++) {
      stappen.add(staat.bereiding.nu()!.stap);
      staat.tik(0.1);
    }
    expect([...stappen]).toEqual(['malen', 'zetten', 'melk', 'deksel']);
    const klaar = staat.bereiding.voor(IK)[0]!;
    expect(staat.bereiding.haalOp(klaar.id, 'ander')).toBeNull();
    expect(staat.bereiding.haalOp(klaar.id, IK)).toBe('cappuccino');
  });
});
