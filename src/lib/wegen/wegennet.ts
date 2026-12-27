/** Eén rijrichting van een stuk weg, midden op de eigen weghelft. */
export interface Strook {
  /** Oost en zuid van het station, in decimeters; na het eerste punt steeds het verschil met het vorige. */
  punten: number[];
  /** Welke stroken je hierna kunt nemen. Leeg waar de kaart ophoudt; nergens anders. */
  verder: number[];
  /** Een woonerf: stapvoets. */
  erf?: 1;
}

/** Waar auto's rijden rond een station. Gemaakt met `scripts/wegennet`. */
export interface Wegennet {
  /** Bronvermelding reist mee met de gegevens. */
  bron: string;
  opgehaald: string;
  stroken: Strook[];
}

/** Van decimeters naar punten in meters. */
export function leesPunten({ punten }: Pick<Strook, 'punten'>): [number, number][] {
  const uit: [number, number][] = [];
  let [x, z] = [0, 0];
  for (let i = 0; i < punten.length; i += 2) {
    [x, z] = [x + punten[i]!, z + punten[i + 1]!];
    uit.push([x / 10, z / 10]);
  }
  return uit;
}

export function pakPunten(plekken: readonly (readonly [number, number])[]): number[] {
  let [x, z] = [0, 0];
  return plekken.flatMap(([px, pz]) => {
    const nu = [Math.round(px * 10), Math.round(pz * 10)] as const;
    const verschil = [nu[0] - x, nu[1] - z];
    [x, z] = nu;
    return verschil;
  });
}
