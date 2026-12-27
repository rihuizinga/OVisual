import type { Uiterlijk } from './bekenden.ts';

const lid = (naam: string, kleur: string, vak: string, anders: Partial<Uiterlijk> = {}): Uiterlijk => ({
  ...{ naam, kleur, vak, broek: '#33405c', huid: '#e0a878', haar: '#5b2f1a', kapsel: 'kort', gereedschap: 'tas' },
  ...anders,
});

const BUS = `<rect x="-24" y="-16" width="48" height="26" rx="5" fill="#d6246e"/>
      <path d="M-20-11 h10 v9 h-10Z M-7-11 h10 v9 h-10Z M6-11 h14 v9 h-14Z"
      fill="#dff1fb"/><g fill="#20242e"><circle cx="-13" cy="11" r="6"/><circle cx="13" cy="11" r="6"/></g>`;
const KRAAM = `<path d="M-20-6 V16 M20-6 V16" stroke="#8a5d38" stroke-width="4"/><rect x="-22" y="4" width="44" height="9" fill="#b98a52"/>
  <path d="M-26-6 L-20-20 H20 L26-6Z" fill="#ffffff"/><path d="M-26-6 L-20-20 H-10 L-13-6Z M0-6 V-20 H10 L13-6Z" fill="#c2452d"/>`;
const SCOOTER = `<path d="M15-22 L21 6 M8-22 H18"
  fill="none" stroke="#20242e" stroke-width="4" stroke-linecap="round"/>
  <path d="M-24 4 Q-22-9 -8-9 L-4 4 H10 L14-10 L21 8 H-24Z"
  fill="#0fa9b8"/><rect x="-23" y="-14" width="18" height="6" rx="3" fill="#20242e"/>
  <g fill="#20242e"><circle cx="-16" cy="11" r="7"/><circle cx="19" cy="11" r="7"/></g>
  <g fill="#ffffff"><circle cx="-16" cy="11" r="2.5"/><circle cx="19" cy="11" r="2.5"/></g>`;
const GEVEL = `<path d="M-18 18 V-8 H-12 V-15 H-6 V-22 H6 V-15 H12 V-8 H18 V18Z" fill="#a8482f" stroke="#fff" stroke-width="2.5"/>
  <path d="M-11-3 h8 v9 h-8Z M3-3 h8 v9 h-8Z M-3-15 h6 v7 h-6Z" fill="#dff1fb"/><path d="M-4 9 h8 v9 h-8Z" fill="#1f4a35"/>`;

/**
 * De enige plek in de code voor een nieuwe agent: één regel met naam, kleur en vak. De sleutel is de rol, met een
 * hoofdletter. Bureau, computer en lijst volgen vanzelf uit de database. Zonder regel krijgt een agent een vast,
 * zelf gekozen uiterlijk; wat je hier niet noemt, krijgt een gewone waarde.
 */
export const NIEUW: Record<string, Uiterlijk> = {
  Bus: lid('Bo', '#d6246e', 'Maakt het busstation en de busrit', { hoofddeksel: 'pet', huid: '#8d5a3a', voorwerp: BUS }),
  Markt: lid('Maud', '#9c5b1c', 'Maakt de Markt van Delft', { kapsel: 'knot', haar: '#a8432a', extra: 'schort', voorwerp: KRAAM }),
  Scooter: lid('Sil', '#0fa9b8', 'Zet huurscooters in Delft', {
    hoofddeksel: 'helm',
    haar: '#241812',
    kapsel: 'lang',
    voorwerp: SCOOTER,
  }),
  Gevel: lid('Geert', '#7d3b2a', 'Maakt de gevels van Delft', { huid: '#f0c39b', haar: '#c97b2a', extra: 'schort', voorwerp: GEVEL }),
};
