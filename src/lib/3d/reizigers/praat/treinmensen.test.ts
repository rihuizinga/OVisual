import { expect, test } from 'vitest';
import { STANDAARD, type Uiterlijk } from '../../personage/uiterlijk';
import { maakPassagier } from '../../trein/reizigers/passagier';
import { alsReiziger } from './treinmensen';
import { persoonVan } from './wie';

const kleding = (koptelefoon: boolean): Uiterlijk => ({ ...STANDAARD, accessoires: { ...STANDAARD.accessoires, koptelefoon } });

// Stond hier een lus die bleef zoeken, dan liep de hele wereld vast zodra zo iemand op het station instapte.
test('wie met een koptelefoon op instapt, houdt die op en wil even niet praten', () => {
  for (let nummer = 0; nummer < 200; nummer++) {
    expect(persoonVan(alsReiziger(maakPassagier(0, nummer, kleding(true)))).afstand).toBe('koptelefoon');
  }
});

test('wie geen koptelefoon draagt, heeft in de trein altijd tijd voor je', () => {
  for (let nummer = 0; nummer < 200; nummer++) {
    expect(persoonVan(alsReiziger(maakPassagier(0, nummer, kleding(false)))).afstand).toBeUndefined();
  }
});
