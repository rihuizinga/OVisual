import type { Pandkenmerken } from '../pand/typen';
import { UITSTEKEND } from './binnenstad';
import { dt } from './dt';
import { torens } from './torens';
import type { Bijzonder, Ingang, Toren } from './typen';
import { ut } from './ut';
import { zh } from './zh';

const ALLES: readonly Bijzonder[] = [dt, ut, zh, torens];

/** Uiterlijk van bekende gebouwen, op nummer in de Basisregistratie Adressen en Gebouwen. */
const VASTGELEGD: Pandkenmerken = Object.assign({}, ...ALLES.map(({ panden }) => panden)) as Pandkenmerken;
export const BEKENDE_PANDEN: Pandkenmerken = {
  ...VASTGELEGD,
  ...Object.fromEntries(Object.entries(UITSTEKEND).map(([bag, uitstekend]) =>
    [bag, { herkomst: 'geschat' as const, ...VASTGELEGD[bag], uitstekend }])),
};
export const TORENS: readonly Toren[] = ALLES.flatMap(({ torens }) => torens ?? []);
export const INGANGEN: readonly Ingang[] = ALLES.flatMap(({ ingangen }) => ingangen ?? []);
