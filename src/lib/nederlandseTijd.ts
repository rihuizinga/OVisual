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
