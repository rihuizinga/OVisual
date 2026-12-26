const PAUZE_MS = 400;

interface Geduld {
  pogingen: number;
  /** Per poging. */
  wachttijdMs: number;
}

const pauze = (ms: number) => new Promise((klaar) => setTimeout(klaar, ms));

/** PDOK hapert soms; daarom proberen we het een paar keer. */
export async function haalPdok<T>(url: string, { pogingen, wachttijdMs }: Geduld, pauzeMs = PAUZE_MS): Promise<T> {
  for (let poging = 1; ; poging++) {
    try {
      const antwoord = await fetch(url, { signal: AbortSignal.timeout(wachttijdMs) });
      if (!antwoord.ok) throw new Error(`PDOK antwoordde met status ${antwoord.status}`);
      return (await antwoord.json()) as T;
    } catch (fout) {
      if (poging === pogingen) throw fout;
      await pauze(pauzeMs * poging);
    }
  }
}
