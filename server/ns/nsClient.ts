import { maakDagbudget } from './dagbudget.ts';

const BASIS = 'https://gateway.apiportal.ns.nl';
const WACHTTIJD_MS = 15_000;
const magNog = maakDagbudget(Number(process.env.NS_MAX_PER_DAG ?? 5000));

export class NsFout extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`NS antwoordde met status ${status}`);
    this.status = status;
  }
}

export async function haalNs<T>(pad: string, parameters: Record<string, string | undefined> = {}): Promise<T> {
  if (!magNog()) throw new Error('Dagbudget voor NS is op');
  const url = new URL(pad, BASIS);
  for (const [naam, waarde] of Object.entries(parameters)) {
    if (waarde !== undefined) url.searchParams.set(naam, waarde);
  }
  const antwoord = await fetch(url, {
    headers: { 'Ocp-Apim-Subscription-Key': process.env.NS_API_KEY ?? '' },
    signal: AbortSignal.timeout(WACHTTIJD_MS),
  });
  if (!antwoord.ok) throw new NsFout(antwoord.status);
  return (await antwoord.json()) as T;
}
