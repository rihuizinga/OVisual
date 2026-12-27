import type { Beeld } from '@/lib/3d/personage/beelden';

type Vorm = Pick<Beeld, 'plek' | 'normaal' | 'index' | 'sier'>;

/** Dezelfde vorm met veel minder driehoeken: hoeken die samen in één blokje van `maat` meter liggen, worden één hoek. */
export function maakGrover({ plek, normaal, index, sier }: Vorm, maat: number) {
  const blokjes = new Map<string, number>();
  const [nieuwPlek, nieuwNormaal, nieuwSier, tel]: [number[], number[], number[], number[]] = [[], [], [], []];
  const naar = Array.from({ length: plek.length / 3 }, (_, i) => {
    const hoek = [plek[i * 3]!, plek[i * 3 + 1]!, plek[i * 3 + 2]!];
    const sleutel = hoek.map((getal) => Math.round(getal / maat)).join();
    const nr = blokjes.get(sleutel) ?? blokjes.size;
    if (!blokjes.has(sleutel)) {
      blokjes.set(sleutel, nr);
      nieuwPlek.push(0, 0, 0);
      nieuwNormaal.push(0, 0, 0);
      nieuwSier.push(sier[i] ? 1 : 0);
      tel.push(0);
    }
    tel[nr]!++;
    for (const as of [0, 1, 2]) {
      nieuwPlek[nr * 3 + as]! += hoek[as]!;
      nieuwNormaal[nr * 3 + as]! += normaal[i * 3 + as]!;
    }
    return nr;
  });
  const nieuwIndex: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [naar[index[i]!]!, naar[index[i + 1]!]!, naar[index[i + 2]!]!];
    if (a !== b && b !== c && a !== c) nieuwIndex.push(a, b, c);
  }
  return { plek: nieuwPlek.map((som, i) => som / tel[Math.floor(i / 3)]!), normaal: nieuwNormaal, sier: nieuwSier, index: nieuwIndex };
}
