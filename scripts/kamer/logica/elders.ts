import type { Gebeurtenis, Taak, Verslag } from '../typen.ts';

/** Deze agents verhuisden naar een eigen computer. Hun logboek staat dus niet meer hier. */
export const EIGEN_COMPUTER = ['Winkel', 'Station', 'Trein', 'Omgeving'];
const VERHUISD = Date.parse('2026-12-26T11:00:00Z');
const VERSCHIL = 2 * 60_000;
const ELDERS = 'Werkt op een eigen computer';

/**
 * Werkt deze agent ergens anders? Dan is een stil logboek hier geen teken van stilte. Dat weten we alleen van wie
 * verhuisd is, of van wie hier nooit een logboek had. Een ontbrekende handeling bewijst niets: die kan ingekort zijn.
 */
export function werktElders(taak: Taak, laatste: Gebeurtenis | undefined, verslag: Verslag | undefined, moment: number, stilNa: number) {
  if (taak.id === 'hoofd') return false;
  if (taak.omschrijving === ELDERS) return true;
  if (!EIGEN_COMPUTER.includes(taak.rol)) return false;
  if (!laatste) return moment > VERHUISD || verslag !== undefined;
  const hier = Date.parse(laatste.tijd);
  if (verslag && Date.parse(verslag.tijd) - hier > VERSCHIL) return true;
  return moment > VERHUISD && (laatste.soort === 'klaar' || taak.klaar || moment - hier > stilNa);
}

const KLAAR = /(^|[.!?]\s+)(ik ben|mijn werk is|alles is) (nu |helemaal )?klaar([.!]|$)/i;
const WACHT = /^ik wacht op (wat er|een nieuwe|nieuw|de volgende (taak|opdracht))/i;

/**
 * Zegt deze agent zelf dat het werk klaar is? Alleen een duidelijke zin telt: "ik ben klaar", of als volgende stap
 * wachten op nieuw werk. "Klaar met de vloer" is één stap en telt dus niet, en wie iets nodig heeft is niet klaar.
 */
export const zegtKlaar = (verslag: Verslag | undefined): boolean =>
  verslag !== undefined && verslag.nodig === '' && (KLAAR.test(verslag.doe) || KLAAR.test(verslag.gelukt) || WACHT.test(verslag.straks));

/** Wie wel een verslag schrijft maar hier nooit een logboek had, krijgt zo toch een plek. */
export function taakUitVerslag(rol: string, verslagen: Verslag[]): Taak {
  const tijden = verslagen.map(({ tijd }) => tijd).sort();
  return {
    ...{ id: `verslag:${rol}`, rol, omschrijving: ELDERS, begonnen: tijden[0]!, laatsteTeken: tijden.at(-1)! },
    ...{ klaar: false, samengevoegd: null, eigenCommits: 0, wijzigingen: [] },
  };
}
