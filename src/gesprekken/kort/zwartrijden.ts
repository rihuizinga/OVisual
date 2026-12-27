/** Korte zinnen rond een gesprek over zwartrijden, zonder getal of invulplek: ze kunnen vooraf worden ingesproken. */
export const ZWARTRIJZINNEN = {
  /** De NS-medewerker loopt naar je toe. */
  aankomst: [
    'Hallo! Ja, jij daar! Heb je even?',
    'Momentje! Ik kom eraan. Ik ren niet, dus blijf even staan.',
    'Goedendag! Dat alarm, dat was voor jou.',
    'Joehoe! Je bent iets vergeten: inchecken!',
    'Wacht even! Ik wil alleen maar praten!',
    'Hé, hallo! Zullen we het even over dat poortje hebben?',
  ],
  /** Jij rent of loopt weg voordat het gesprek klaar is. */
  wegrennen: [
    'Hé! Ik was nog niet klaar met aardig zijn!',
    'Rustig aan! De vloer is glad!',
    'Ja hoor, ren maar! Ik ken alle uitgangen!',
    'Oké! Dan bel ik de conducteur! Die heeft ook benen!',
    'Je loopt mooi! Maar wel de verkeerde kant op!',
    'Ik ga niet rennen! Ik heb nieuwe schoenen!',
    'Dan praten we straks wel verder!',
    'Tot zo! Het station is kleiner dan je denkt!',
  ],
  /** De conducteur herkent je later in de trein. */
  conducteur: [
    'Aha! Het station had al over jou gebeld.',
    'Kijk, daar hebben we die van het poortje.',
    'Zit je goed? Mooi. Dan nu nog een kaartje.',
    'Wij moeten even praten. Het duurt korter dan de rit.',
    'Jou zocht ik! En dan zit je hier gewoon.',
    'Zonder piep naar binnen, hoorde ik. Zullen we dat even oplossen?',
  ],
} as const satisfies Record<string, readonly string[]>;
