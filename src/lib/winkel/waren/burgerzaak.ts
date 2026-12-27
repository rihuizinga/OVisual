import type { Rij, Warengroep } from './rij';

const BURGER = [0.115, 0.085, 0.115] as const;
const BAKJE = [0.12, 0.075, 0.12] as const;

const BURGERS: Rij[] = [
  ['burger-rund', 'hamburger', 545, 'Gloeiplaat', 'broodje', BURGER, '#c9853f', '#5a2f18', 'zakje'],
  ['burger-kaas', 'cheeseburger', 595, 'Gloeiplaat', 'broodje', BURGER, '#c9853f', '#f7c33c', 'zakje'],
  ['burger-kip', 'kipburger', 625, 'Gloeiplaat', 'broodje', BURGER, '#d59a52', '#e0a14a', 'zakje'],
  ['burger-plant', 'burger zonder vlees', 645, 'Gloeiplaat', 'broodje', BURGER, '#c08a4c', '#7a5a33', 'zakje'],
  ['friet-burger', 'bakje friet', 350, 'Gloeiplaat', 'bak', BAKJE, '#f2c14e', '#c8321f', 'wikkel'],
  ['uienringen', 'uienringen', 395, 'Gloeiplaat', 'bak', BAKJE, '#d9963f', '#c8321f', 'wikkel'],
];

export const BURGERZAAK: readonly Warengroep[] = [['burger', 'eten', 5, BURGERS]];
