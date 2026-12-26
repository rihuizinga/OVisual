/** Hoekpunt met alles wat mee moet: twee maten op de muur vooraan, daarna vrije getallen. */
export type Hoek = readonly number[];
export type Blok = readonly [x0: number, y0: number, x1: number, y1: number];

/** Snijdt een veelhoek in tweeën langs een rechte lijn op as 0 of 1: eerst wat eronder ligt, dan wat erboven ligt. */
function splits(hoeken: readonly Hoek[], as: 0 | 1, grens: number): [Hoek[], Hoek[]] {
  const [onder, boven]: [Hoek[], Hoek[]] = [[], []];
  hoeken.forEach((a, i) => {
    const b = hoeken[(i + 1) % hoeken.length]!;
    const [da, db] = [a[as]! - grens, b[as]! - grens];
    if (da <= 0) onder.push(a);
    if (da >= 0) boven.push(a);
    if (da * db < 0) {
      const snede = a.map((waarde, k) => waarde + ((b[k]! - waarde) * da) / (da - db));
      onder.push(snede);
      boven.push(snede);
    }
  });
  return [onder, boven];
}

/** Verdeelt een veelhoek in het stuk binnen een blok en de stukken erbuiten. */
export function snijBlok(hoeken: readonly Hoek[], [x0, y0, x1, y1]: Blok): { binnen: Hoek[]; buiten: Hoek[][] } {
  const buiten: Hoek[][] = [];
  let rest: Hoek[] = [...hoeken];
  for (const [as, grens, onderIsBuiten] of [[0, x0, true], [0, x1, false], [1, y0, true], [1, y1, false]] as const) {
    const [onder, boven] = splits(rest, as, grens);
    buiten.push(onderIsBuiten ? onder : boven);
    rest = onderIsBuiten ? boven : onder;
  }
  return { binnen: oppervlak(rest) > 1e-6 ? rest : [], buiten: buiten.filter((stuk) => oppervlak(stuk) > 1e-6) };
}

/** Oppervlak op de muur in vierkante meters. */
export function oppervlak(hoeken: readonly Hoek[]): number {
  let som = 0;
  hoeken.forEach((a, i) => {
    const b = hoeken[(i + 1) % hoeken.length]!;
    som += a[0]! * b[1]! - b[0]! * a[1]!;
  });
  return Math.abs(som) / 2;
}
