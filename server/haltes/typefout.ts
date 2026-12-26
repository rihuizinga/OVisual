const MIN_LETTERS = 5;

/** Hooguit één letter te veel, te weinig, anders of verwisseld. */
export function scheeltEen(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let begin = 0;
  while (begin < a.length && a[begin] === b[begin]) begin++;
  const [restA, restB] = [a.slice(begin), b.slice(begin)];
  return (
    restA.slice(1) === restB.slice(1) || restA.slice(1) === restB || restA === restB.slice(1) ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

/** Verbetert woorden die nergens voorkomen naar het meest gebruikte woord dat er één letter van scheelt. */
export function verbeter(gezocht: string[], bekend: ReadonlyMap<string, number>): string[] {
  return gezocht.map((woord) => {
    if (woord.length < MIN_LETTERS || bekend.has(woord)) return woord;
    const [beste] = [...bekend].filter(([ander]) => ander.length >= MIN_LETTERS && scheeltEen(woord, ander)).sort((a, b) => b[1] - a[1]);
    return beste?.[0] ?? woord;
  });
}
