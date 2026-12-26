import { bladeren, bootmotor, bouw, gracht, kauw, meeuw, stadsruis } from '../klank/buiten';
import { kwaak, plons } from '../klank/straat/water';
import { koeren, opvliegen, servies } from '../klank/straat/markt';
import { kort, LAAG, lus, rijdend, soms, type Soort } from './soort';

export const BUITEN = {
  stad: lus('Verkeer in de verte, als één zacht geruis', 'er loopt een drukke weg in de buurt', [25, 320, 0.42], stadsruis,
    { rate: LAAG, zone: 'lucht', belang: 0.6 }),
  gracht: lus('Water klotst tegen de kade', 'er is een gracht of vijver dichtbij', [4, 35, 0.4], gracht,
    { rate: LAAG, zone: 'lucht', belang: 0.7 }),
  bomen: lus('Bladeren ruisen in de wind', 'er staan bomen en het waait', [5, 45, 0.5], bladeren, { zone: 'lucht', belang: 0.6 }),
  eenden: soms('Eenden kwaken', 'er zwemmen eenden in de gracht', [3, 32, 0.36], kwaak, { zone: 'lucht', stilte: [3, 14], varianten: 5 }),
  plons: kort('Een plons met een paar belletjes', 'een eend landt op het water', [3, 26, 0.38], plons, { zone: 'lucht' }),
  boot: rijdend('Pruttelend bootje', 'er vaart een boot door de gracht', [4, 75, 0.6], [bootmotor],
    { rate: LAAG, zone: 'lucht', top: 3, toeren: 0.4 }),
  meeuwen: soms('Meeuwen roepen af en toe', 'er vliegen meeuwen rond', [12, 160, 0.42], meeuw,
    { zone: 'lucht', stilte: [3, 14], varianten: 5 }),
  kauwen: soms('Kauwen roepen kort en hees', 'er zitten kauwen op een toren of dak', [10, 110, 0.36], kauw,
    { zone: 'lucht', stilte: [2, 10], varianten: 5 }),
  duiven: soms('Duiven koeren', 'er scharrelen duiven rond', [2.5, 26, 0.36], koeren, { zone: 'lucht', stilte: [1.5, 8], varianten: 5 }),
  duifvlucht: kort('Klapperende vleugels', 'duiven vliegen op', [3, 28, 0.42], opvliegen, { zone: 'lucht' }),
  servies: soms('Glazen, kopjes en lepeltjes', 'er zitten mensen op een terras', [2.5, 26, 0.3], servies,
    { stilte: [0.6, 5], varianten: 6 }),
  bouwplaats: soms('Hameren, boren en een plank die valt', 'er wordt overdag gebouwd', [12, 170, 0.46], bouw,
    { zone: 'lucht', stilte: [2, 9], varianten: 6 }),
  meeuw: kort('Eén meeuw roept', 'een meeuw vliegt op', [10, 130, 0.42], meeuw, { zone: 'lucht' }),
} satisfies Record<string, Soort>;
