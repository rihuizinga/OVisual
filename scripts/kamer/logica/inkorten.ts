import type { Boek, Laatje, Probleem, Taak, Verslag } from '../typen.ts';

/** Hoeveel echte problemen dit zijn; een gebundeld probleem telt voor alles wat erin zit. */
export const aantalVan = (problemen: Probleem[]) => problemen.reduce((som, { aantal = 1 }) => som + aantal, 0);
/** Hoeveel bestanden een taak echt veranderde, ook als de lijst is ingekort. */
export const aantalBestanden = ({ wijzigingen, meer = 0 }: Taak) => wijzigingen.length + meer;
const isCode = ({ soort }: Pick<Boek, 'soort'>) => soort === 'code';
export const aantalCode = ({ boeken, meer = 0 }: Laatje) => boeken.filter(isCode).length + meer;

/** Alleen de nieuwste bestanden, met het aantal dat ontbreekt. Van werk dat klaar is, is de lijst niet meer nodig. */
export function kortTaak(taak: Taak, max: number): Taak {
  // Eén bestand blijft als er geen commits zijn: daaraan ziet een oudere pagina dat er iets te controleren is.
  const plek = taak.samengevoegd ? 0 : taak.klaar ? Math.min(max, taak.eigenCommits ? 0 : 1) : max;
  if (taak.wijzigingen.length <= plek) return taak;
  const nieuwste = taak.wijzigingen.toSorted((a, b) => b.tijd.localeCompare(a.tijd)).slice(0, plek);
  return { ...taak, wijzigingen: nieuwste, meer: taak.wijzigingen.length - plek + (taak.meer ?? 0) };
}

/** Wat open staat plus de laatst opgeloste. Van elke soort hoogstens `los` apart; de rest wordt één regel met een aantal. */
export function kortProblemen(problemen: Probleem[], opgelost: number, los: number): Probleem[] {
  const klaar = problemen.filter(({ opgelostOp }) => opgelostOp).sort((a, b) => a.opgelostOp!.localeCompare(b.opgelostOp!));
  const groepen = Map.groupBy(
    problemen.filter(({ opgelostOp }) => !opgelostOp),
    ({ soort, ernst, rol }) => `${soort}|${ernst}|${rol}`,
  );
  const open = [...groepen].flatMap(([groep, leden]) => {
    const rest = leden.slice(los);
    if (rest.length < 2) return leden;
    const aantal = aantalVan(rest);
    return [...leden.slice(0, los), { ...rest[0]!, id: `bundel:${groep}`, titel: `Nog ${aantal} dingen van deze soort`, aantal }];
  });
  return [...open, ...klaar.slice(Math.max(0, klaar.length - opgelost))];
}

/** De laatst veranderde boeken van een laatje, met het aantal codebestanden dat ontbreekt. */
export function kortLaatje(laatje: Laatje, max: number): Laatje {
  if (laatje.boeken.length <= max) return laatje;
  const opTijd = laatje.boeken.toSorted((a, b) => (b.commit?.tijd ?? '').localeCompare(a.commit?.tijd ?? ''));
  return { ...laatje, boeken: opTijd.slice(0, max), meer: opTijd.slice(max).filter(isCode).length };
}

export const laatsteVerslagen = (verslagen: Verslag[], aantal: number) =>
  [...Map.groupBy(verslagen, ({ rol }) => rol).values()].flatMap((eigen) => eigen.slice(-aantal));

/** Van elke rol alleen de laatste taak: genoeg om te zien wie er werkt. */
export const laatsteTaken = (taken: Taak[]) => [
  ...new Map(taken.toSorted((a, b) => a.begonnen.localeCompare(b.begonnen)).map((taak) => [taak.rol, taak])).values(),
];
