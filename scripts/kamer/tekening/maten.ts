/** Tekst komt uit logboeken en git, dus altijd veilig maken voor SVG en HTML. */
export const veilig = (tekst: string) => tekst.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const tekst = (inhoud: string, x: number, y: number, maat: number, extra = '') =>
  `<text x="${x}" y="${y}" font-size="${maat}" ${extra}>${veilig(inhoud)}</text>`;

export const reeks = (aantal: number, teken: (i: number) => string) => Array.from({ length: aantal }, (_, i) => teken(i)).join('');

/** Kort tekst in zodat die in een breedte past; een letter is gemiddeld iets meer dan half zo breed als hoog. */
export function passend(inhoud: string, breedte: number, maat: number): string {
  const past = Math.floor(breedte / (maat * 0.54));
  return inhoud.length <= past ? inhoud : `${inhoud.slice(0, Math.max(1, past - 1)).trimEnd()}…`;
}
