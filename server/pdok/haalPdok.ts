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

interface Pagina<T> {
  features: T[];
  links?: { rel: string; href: string }[];
}

const MAX_PAGINAS = 10;
const HOOGSTENS_MS = 4 * 60_000;

/**
 * Alle objecten van een vraag; PDOK geeft er hoogstens duizend per keer. Lukt niet alles, dan mislukt het geheel:
 * een halve kaart zonder dat iemand het weet is erger dan geen kaart.
 */
export async function haalAllePaginas<T>(url: string, geduld: Geduld, pauzeMs = PAUZE_MS): Promise<T[]> {
  const tot = Date.now() + HOOGSTENS_MS;
  const uit: T[] = [];
  let volgende: string | undefined = url;
  for (let pagina = 1; volgende; pagina++) {
    if (pagina > MAX_PAGINAS) throw new Error(`PDOK heeft meer dan ${MAX_PAGINAS} pagina's`);
    if (Date.now() > tot) throw new Error("PDOK doet te lang over alle pagina's");
    const { features, links = [] }: Pagina<T> = await haalPdok<Pagina<T>>(volgende, geduld, pauzeMs);
    uit.push(...features);
    volgende = links.find(({ rel }) => rel === 'next')?.href;
    if (volgende && new URL(volgende).origin !== new URL(url).origin) throw new Error('PDOK verwijst naar een andere site');
  }
  return uit;
}
