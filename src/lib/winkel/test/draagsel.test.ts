import { expect, test } from 'vitest';
import { maakDraagboek } from '../draagsel';
import type { Bon } from '../kassa';
import { BALIE, Winkelstaat } from '../winkelstaat';

const vak = (product: string) => ({ id: product, product, ruimte: 6, deur: null });
const bon = (tas: number): Bon =>
  ({ nummer: 1, producten: [], bedrag: { spullen: 0, statiegeld: 0, tas, totaal: tas }, betaald: 'pas' });

function begin() {
  const staat = new Winkelstaat({ vakken: [vak('appel'), vak('chips')], deuren: [], kassas: ['kassa'], poort: false, rijplekken: 2 });
  return { staat, boek: maakDraagboek(() => staat) };
}

test('je ziet wat iemand van het schap pakt, los of in een mandje', () => {
  const { staat, boek } = begin();
  expect(boek.onbetaald('an')).toBeNull();
  staat.pak('an', 'appel');
  expect(boek.onbetaald('an')).toEqual({ soort: 'los', producten: ['appel'] });
  staat.pakMandje('an');
  staat.pak('an', 'chips');
  expect(boek.onbetaald('an')).toEqual({ soort: 'mandje', producten: ['appel', 'chips'] });
  expect(boek.onbetaald('bo')).toBeNull();
});

test('een bestelling aan de balie heb je nog niet in handen', () => {
  const { staat, boek } = begin();
  staat.neemAan('an', 'cappuccino', BALIE);
  expect(boek.onbetaald('an')).toBeNull();
  boek.koop('an', ['cappuccino'], null);
  expect(boek.betaald('an')).toEqual({ soort: 'los', producten: ['cappuccino'] });
});

test('na het betalen gaat alles in de tas die je kocht, en anders zie je er hooguit twee', () => {
  const { boek } = begin();
  boek.koop('an', ['appel', 'chips', 'appel'], bon(0));
  expect(boek.betaald('an')).toEqual({ soort: 'los', producten: ['chips', 'appel'] });
  boek.koop('bo', ['appel', 'chips', 'appel'], bon(35));
  expect(boek.betaald('bo')).toEqual({ soort: 'tas', producten: ['appel', 'chips', 'appel'] });
  boek.vergeet('bo');
  expect(boek.betaald('bo')).toBeNull();
});
