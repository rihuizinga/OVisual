import { nederlandseTijd } from '@/lib/nederlandseTijd';

function groet(moment: number): string {
  const uur = Number(nederlandseTijd(new Date(moment)).tijd.slice(0, 2));
  return uur < 6 || uur >= 18 ? 'Goedenavond' : uur < 12 ? 'Goedemorgen' : 'Goedemiddag';
}

export const vraag = (moment: number) => `${groet(moment)}, mag ik je vervoerbewijs zien?`;
export const IN_ORDE = ['Dank je wel, helemaal goed. Goede reis!', 'Prima, die is goed. Fijne reis nog!', 'Dank je. Alles in orde.'];
export const LATER = 'Laat maar even. Ik kom later nog eens langs.';
export const MAG_IK_LANGS = 'Mag ik er even langs?';
export const BIJNA_ER = 'We zijn er bijna, ik moet naar mijn deur. Goede reis!';

/** Voor wie het niet ziet of hoort: wat het apparaat zegt. */
export const [GOED, NIET_GOED] = ['Je pas is goed. Je bent ingecheckt.', 'Je bent niet ingecheckt.'];

/** Wat er te horen is als een ander niet heeft ingecheckt: om en om, de conducteur begint. Geen bedragen en geen ruzie. */
export const NIET_INGECHECKT: readonly (readonly [conducteur: string, reiziger: string, conducteur: string])[] = [
  ['Hm, deze is niet ingecheckt.', 'O nee! Helemaal vergeten.', 'Dat kan gebeuren. Ik maak er een melding van.'],
  ['Ik zie geen check-in op deze pas.', 'Ik had zo’n haast. Sorry.', 'Goed dat je het zegt. Ik schrijf het even op.'],
  ['Deze pas zegt dat je er niet bent.', 'Oei. Ik heb geen kaartje.', 'Dan nemen we samen even je gegevens door.'],
];

/** Verhalen die kloppen nadat het apparaat gepiept heeft; de andere beginnen vóór het scannen. */
export const [NA_GOED, NA_FOUT] = [
  ['controle-overstap', 'controle-babbel', 'controle-kind', 'controle-haast', 'controle-goede-trein'],
  ['controle-vergeten', 'controle-zwartrijder'],
];
