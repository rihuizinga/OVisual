const datum = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', month: 'numeric', day: 'numeric' });

/** Van na Sinterklaas tot en met Driekoningen klinkt een kerstlied gewoon. */
export function feestmaand(moment: number): boolean {
  const delen = datum.formatToParts(moment);
  const getal = (soort: string) => Number(delen.find(({ type }) => type === soort)!.value);
  const [maand, dag] = [getal('month'), getal('day')];
  return (maand === 12 && dag >= 6) || (maand === 1 && dag <= 6);
}
