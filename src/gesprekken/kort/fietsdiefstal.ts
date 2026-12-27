/** Korte zinnen van de politie rond een gestolen fiets, zonder getal of invulplek: ze kunnen vooraf worden ingesproken. */
export const FIETSDIEFSTALZINNEN = {
  /** De agenten zien jou met de fiets van een ander en spreken je aan. */
  aanspreken: [
    'Goedendag! Mogen we u heel even storen?',
    'Hallo daar! Die fiets, daar willen we het over hebben.',
    'Dag! Blijft u even staan? De fiets ook graag.',
    'Joehoe! Politie! Niet schrikken, wel stoppen.',
    'Momentje! Wij zijn te voet, dus een beetje geduld graag.',
    'Meekomen hoeft niet. Even praten wel.',
    'Mooie fiets! Mogen wij weten van wie?',
    'Hallo! Heeft u een minuutje voor ons en een fiets?',
  ],
  /** Jij fietst toch door, tijdens of na het gesprek. */
  doorfietsen: [
    'Hé! We waren nog niet uitgepraat!',
    'Halt! … Nou. Dat werkt dus alleen in films.',
    'U vergeet iets! Afstappen!',
    'Wij komen er zo aan! Zo is een ruim begrip!',
    'Breng hem straks wel terug, hè!',
    'Collega, ren jij, of zal ik kijken?',
    'Rustig aan in de bocht! Het is niet eens uw fiets!',
    'We zien u nog wel! Ergens! Ooit!',
  ],
} as const satisfies Record<string, readonly string[]>;
