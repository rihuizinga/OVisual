import { serverAdres } from './adres';

type Parameters = Record<string, string | number | boolean | undefined>;

/** Haalt gegevens op bij onze eigen server. */
export async function haalJson<T>(pad: string, parameters: Parameters = {}, signal?: AbortSignal): Promise<T> {
  const vraag = new URLSearchParams();
  for (const [naam, waarde] of Object.entries(parameters)) {
    if (waarde !== undefined) vraag.set(naam, String(waarde));
  }
  const antwoord = await fetch(serverAdres(`${pad}?${vraag}`), { signal });
  if (!antwoord.ok) throw new Error(`Server antwoordde met status ${antwoord.status}`);
  return (await antwoord.json()) as T;
}
