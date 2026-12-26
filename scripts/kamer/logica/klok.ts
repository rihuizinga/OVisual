const SECONDE = 1000;

export interface Klokstand {
  uren: number;
  minuten: number;
  seconden: number;
  licht: 'dag' | 'avond' | 'nacht';
}

/** Hoe laat het in Nederland is, ook als de kijker of deze computer ergens anders staat. */
export function klokstand(moment: number): Klokstand {
  const tijd = new Date(moment).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam', hourCycle: 'h23' });
  const [uren, minuten, seconden] = tijd.split(':').map(Number) as [number, number, number];
  return { uren, minuten, seconden, licht: uren >= 8 && uren < 17 ? 'dag' : uren >= 6 && uren < 21 ? 'avond' : 'nacht' };
}

/** Zo lang duurt het tot de volgende hele seconde; dan tikt de klok gelijk met de echte tijd. */
export const totVolgendeTik = (nu: number) => SECONDE - (nu % SECONDE);

export function geleden(tijd: string, moment: number): string {
  const minuten = Math.max(0, Math.floor((moment - Date.parse(tijd)) / 60_000));
  if (minuten < 1) return 'zojuist';
  if (minuten < 60) return `${minuten} min geleden`;
  const uren = Math.floor(minuten / 60);
  if (uren < 24) return `${uren} uur geleden`;
  const dagen = Math.floor(uren / 24);
  return `${dagen} ${dagen === 1 ? 'dag' : 'dagen'} geleden`;
}
