import type { Gebeurtenis, Taak, Verslag } from '../typen.ts';

/** Deze agents verhuisden naar een eigen computer. Hun logboek staat dus niet meer hier. */
export const EIGEN_COMPUTER = ['Winkel', 'Station', 'Trein', 'Omgeving'];
const VERHUISD = Date.parse('2026-12-26T11:00:00Z');
const VERSCHIL = 2 * 60_000;

/**
 * Werkt deze agent ergens anders? Dan is een stil logboek hier geen teken van stilte. Dat zien we aan een
 * verslag dat nieuwer is dan het logboek, of we weten het omdat de agent verhuisd is.
 */
export function werktElders(taak: Taak, laatste: Gebeurtenis | undefined, verslag: Verslag | undefined, moment: number, stilNa: number) {
  if (taak.id === 'hoofd') return false;
  if (!laatste) return verslag !== undefined;
  const hier = Date.parse(laatste.tijd);
  if (verslag && Date.parse(verslag.tijd) - hier > VERSCHIL) return true;
  return EIGEN_COMPUTER.includes(taak.rol) && moment > VERHUISD && (laatste.soort === 'klaar' || taak.klaar || moment - hier > stilNa);
}

/** Wie wel een verslag schrijft maar hier nooit een logboek had, krijgt zo toch een plek. */
export function taakUitVerslag(rol: string, verslagen: Verslag[]): Taak {
  const tijden = verslagen.map(({ tijd }) => tijd).sort();
  return {
    ...{ id: `verslag:${rol}`, rol, omschrijving: 'Werkt op een eigen computer', begonnen: tijden[0]!, laatsteTeken: tijden.at(-1)! },
    ...{ klaar: false, samengevoegd: null, eigenCommits: 0, wijzigingen: [] },
  };
}
