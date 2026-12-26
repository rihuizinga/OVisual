const POGINGEN = 3;
const WACHTTIJD_MS = 12_000;
const PAUZE_MS = 400;

const pauze = (ms: number) => new Promise((klaar) => setTimeout(klaar, ms));

/** PDOK hapert soms heel even; daarom proberen we het een paar keer. */
export async function haalPdok<T>(url: string, pauzeMs = PAUZE_MS): Promise<T> {
  for (let poging = 1; ; poging++) {
    try {
      const antwoord = await fetch(url, { signal: AbortSignal.timeout(WACHTTIJD_MS) });
      if (!antwoord.ok) throw new Error(`PDOK antwoordde met status ${antwoord.status}`);
      return (await antwoord.json()) as T;
    } catch (fout) {
      if (poging === POGINGEN) throw fout;
      await pauze(pauzeMs * poging);
    }
  }
}
