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
