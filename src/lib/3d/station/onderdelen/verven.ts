import type { Verf } from '../basis/vormen';

/** Vaste kleuren van stationsmeubilair. */
export const STAAL: Verf = { kleur: '#b9bec2', ruw: 0.32, metaal: 0.85 };
export const DONKERSTAAL: Verf = { kleur: '#3c4247', ruw: 0.45, metaal: 0.6 };
export const ZWART: Verf = { kleur: '#15171a', ruw: 0.5 };
export const BLAUW: Verf = { kleur: '#0b3b91', ruw: 0.35 };
export const GEEL: Verf = { kleur: '#ffc917', ruw: 0.4 };
export const WIT: Verf = { kleur: '#eceeec', ruw: 0.45 };
export const HOUT: Verf = { kleur: '#a87444', ruw: 0.55 };
export const DONKERHOUT: Verf = { kleur: '#8d5e36', ruw: 0.55 };
export const ROOD: Verf = { kleur: '#c8222d', ruw: 0.4 };
export const GLASVERF: Verf = { kleur: '#ffffff', ruw: 0.06 };
export const licht = (kleur: string, gloed = 1): Verf => ({ kleur, ruw: 0.6, gloed });
