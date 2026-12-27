import type { Marktkraam } from '@/lib/gesprek';

/** Wat een koopman over het plein roept als je langsloopt. Zonder prijs en zonder invulplek, zodat alles ingesproken kan worden. */
export const MARKTKRETEN: Readonly<Record<Marktkraam, readonly string[]>> = {
  groentekraam: [
    'Mooie appels! Rood en groen!',
    'Sinaasappels! Pas op, ze rollen!',
    'Peren! Vandaag hard, morgen zacht!',
    'Kijk ze eens glimmen, die appels!',
    'Citroenen! Voor wie nog niet wakker is!',
    'Fruit! Het groeit gewoon aan bomen!',
    'Kom maar kijken, het fruit bijt niet!',
    'Wie wil er een appel met een blaadje?',
  ],
  kaaskraam: [
    'Kaas! Jong, belegen en oud!',
    'Oude kaas! Hij heeft de tijd gehad!',
    'Mooie kaas! Met en zonder gaten!',
    'Wie houdt er niet van kaas? Niemand!',
    'Kom maar ruiken! Of blijf waar je bent, dan ruik je het ook!',
    'Kaas voor op brood! Kaas voor zonder brood!',
    'Jonge kaas! Zo zacht als een maandag vrij!',
    'Een rode, een gele, en allemaal kaas!',
  ],
  broodkraam: [
    'Brood! Vers brood!',
    'Ruik je dat? Dat is brood!',
    'Knapperige korst, zachte binnenkant!',
    'Brood! Met aan elke kant een kapje!',
    'Donker brood, licht brood, dik brood!',
    'Wie heeft er trek? Ik zie het aan je neus!',
    'Vannacht gebakken! Ik was erbij!',
    'Brood! Daar kun je mee thuiskomen!',
  ],
  stofkraam: [
    'Stoffen! Voel maar even!',
    'Mooi blauw! We zijn in Delft!',
    'Warme truien! Eentje per persoon past het best!',
    'Lappen en restjes! Alles vindt een thuis!',
    'Gordijnen? Eerst je raam meten!',
    'Rood, blauw, grijs! Kies een humeur!',
    'Kijken met je handen, dat mag hier!',
    'Stof! Maar dan de goede soort!',
  ],
};
