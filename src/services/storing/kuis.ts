/** Meldingen van de browser zelf over een wegvallende verbinding of een afgebroken verzoek: dat is geen storing in de app. */
const GEWOON = /failed to fetch|load failed|networkerror|aborted|abort/i;
const [TEKST_LANG, REGELS] = [160, 5];

/** Haalt alles weg wat over de reiziger kan gaan: adressen met wat erachter staat, e-mail, plekken en lange nummers. */
export function kuis(tekst: string): string {
  return tekst
    .replace(/\b[a-z]+:\/\/[^\s)]*\/([^\s/)?#]*)[^\s):]*/gi, '$1')
    .replace(/\S+@\S+\.\S+/g, '#')
    .replace(/-?\d+[.,]\d{3,}/g, '#')
    .replace(/\d{4,}/g, '#')
    .replace(/\s+/g, ' ').trim().slice(0, TEKST_LANG);
}

/** Alleen de bestandsnaam met regel en kolom, zodat we zien waar in de code het misging. */
export function kuisSpoor(spoor = ''): string[] {
  return [...spoor.matchAll(/([\w.-]+\.[cm]?[jt]sx?)(?:\?[^\s:)]*)?:(\d+):(\d+)/g)].slice(0, REGELS).map(([, naam, regel, kolom]) =>
    `${naam}:${regel}:${kolom}`.slice(0, 80));
}

export function isGewoon(fout: unknown): boolean {
  const { name = '', message = String(fout) } = (fout ?? {}) as Partial<Error>;
  return name === 'AbortError' || name === 'LaadFout' || GEWOON.test(message);
}

/** Welk soort toestel, zonder alles waarmee je iemand herkent: 'iPhone 18 Safari'. */
export function noemToestel(agent: string): string {
  const [, ios] = /OS (\d+)_\d+/.exec(agent) ?? [];
  const [, android] = /Android (\d+)/.exec(agent) ?? [];
  const soort = /iPhone/.test(agent) ? `iPhone ${ios ?? ''}` : /iPad/.test(agent) ? `iPad ${ios ?? ''}` : android ? `Android ${android}`
    : /Mac OS X/.test(agent) ? 'Mac' : /Windows/.test(agent) ? 'Windows' : 'anders';
  const browser = /Firefox|FxiOS/.test(agent) ? 'Firefox' : /EdgA?\//.test(agent) ? 'Edge' : /Chrome|CriOS/.test(agent) ? 'Chrome'
    : /Safari/.test(agent) ? 'Safari' : 'anders';
  return `${soort.trim()} ${browser}`;
}
