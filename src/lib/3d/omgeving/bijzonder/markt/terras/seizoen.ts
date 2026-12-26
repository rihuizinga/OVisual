const DAG = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', month: 'numeric', day: 'numeric' });

export interface Seizoen {
  /** Van november tot en met maart staan er minder tafels en zijn de parasols dicht. */
  winter: boolean;
  /** De boom staat er van 6 december tot en met 6 januari. */
  kerstboom: boolean;
}

/** Hoe de Markt erbij staat op deze dag in Nederland. */
export function seizoenOp(nu: number): Seizoen {
  const deel = (soort: string) => Number(DAG.formatToParts(nu).find(({ type }) => type === soort)!.value);
  const [maand, dag] = [deel('month'), deel('day')];
  return { winter: maand >= 11 || maand <= 3, kerstboom: (maand === 12 && dag >= 6) || (maand === 1 && dag <= 6) };
}
