/** Spoor 5 hoort ook bij 5a en 5b, maar 5a niet bij 5b. */
export function zelfdeSpoor(a: string, b: string): boolean {
  if (a === b) return true;
  const [nummerA, nummerB] = [parseInt(a, 10), parseInt(b, 10)];
  return nummerA === nummerB && (String(nummerA) === a || String(nummerB) === b);
}
