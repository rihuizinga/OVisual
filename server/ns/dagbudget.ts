/** Alle bezoekers delen één NS-sleutel; dit begrenst hoeveel verzoeken we er per dag mee doen. */
export function maakDagbudget(max: number) {
  let dag = '';
  let gebruikt = 0;

  return (nu = new Date()): boolean => {
    const vandaag = nu.toISOString().slice(0, 10);
    if (vandaag !== dag) [dag, gebruikt] = [vandaag, 0];
    if (gebruikt >= max) return false;
    gebruikt += 1;
    return true;
  };
}
