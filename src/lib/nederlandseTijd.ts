const opmaak = new Intl.DateTimeFormat('nl-NL', {
  timeZone: 'Europe/Amsterdam',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Geeft het tijdstip in Nederland als waarden voor datum- en tijdvelden. */
export function nederlandseTijd(tijdstip: Date): { datum: string; tijd: string } {
  const deel = Object.fromEntries(opmaak.formatToParts(tijdstip).map(({ type, value }) => [type, value]));
  return {
    datum: `${deel.year}-${deel.month}-${deel.day}`,
    tijd: `${deel.hour}:${deel.minute}`,
  };
}

/** "09:05" voor een ISO-tijdstip; leeg als het tijdstip ontbreekt. */
export function klok(iso: string): string {
  return iso ? nederlandseTijd(new Date(iso)).tijd : '';
}

export function minutenTussen(begin: string, eind: string): number {
  return Math.round((Date.parse(eind) - Date.parse(begin)) / 60_000);
}

/** "37 min" of "1 u 5 min". */
export function duur(minuten: number): string {
  const [uren, rest] = [Math.floor(minuten / 60), minuten % 60];
  return [uren > 0 && `${uren} u`, (rest > 0 || uren === 0) && `${rest} min`].filter(Boolean).join(' ');
}

const dagopmaak = new Intl.DateTimeFormat('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const DAG_MS = 24 * 60 * 60 * 1000;

/** "ma 28 dec" voor een datum als 2026-12-28. */
export const korteDatum = (datum: string) => dagopmaak.format(new Date(`${datum}T12:00:00Z`));

/** "morgen", "gisteren" of "ma 28 dec" voor een datum als 2026-12-28; leeg als het vandaag is. */
export function dagnaam(datum: string, nu: number): string {
  if (!datum) return '';
  const vandaag = nederlandseTijd(new Date(nu)).datum;
  const verschil = Math.round((Date.parse(datum) - Date.parse(vandaag)) / DAG_MS);
  return { [-1]: 'gisteren', 0: '', 1: 'morgen' }[verschil] ?? korteDatum(datum);
}

/** Zelfde als `dagnaam`, voor een ISO-tijdstip. */
export const dagVan = (iso: string, nu: number) => (iso ? dagnaam(nederlandseTijd(new Date(iso)).datum, nu) : '');

/** "11:52", of "gisteren 11:52" als het niet vandaag is. */
export function dagEnTijd(moment: number, nu: number): string {
  const iso = new Date(moment).toISOString();
  return [dagVan(iso, nu), klok(iso)].filter(Boolean).join(' ');
}

export const metHoofdletter = (tekst: string) => tekst.charAt(0).toUpperCase() + tekst.slice(1);
