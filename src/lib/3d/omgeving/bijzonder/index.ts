import type { Pandkenmerken } from '../pand/typen';
import { dt } from './dt';
import type { Bijzonder, Toren } from './typen';

const ALLES: readonly Bijzonder[] = [dt];

/** Uiterlijk van bekende gebouwen, op nummer in de Basisregistratie Adressen en Gebouwen. */
export const BEKENDE_PANDEN: Pandkenmerken = Object.assign({}, ...ALLES.map(({ panden }) => panden)) as Pandkenmerken;
export const TORENS: readonly Toren[] = ALLES.flatMap(({ torens }) => torens ?? []);
