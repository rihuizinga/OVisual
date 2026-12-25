const opmaak = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Amsterdam', timeZoneName: 'longOffset' });

function verschil(tijdstip: Date): string {
  const naam = opmaak.formatToParts(tijdstip).find((deel) => deel.type === 'timeZoneName')?.value;
  return naam?.replace('GMT', '') || '+00:00';
}

/** Maakt van een Nederlandse datum en tijd een tijdstip met tijdzone. */
export function metTijdzone(datum: string, tijd: string): string {
  const kaal = `${datum}T${tijd}:00`;
  // Eerst schatten met wintertijd, dan het verschil op dat moment gebruiken.
  return kaal + verschil(new Date(`${kaal}+01:00`));
}
