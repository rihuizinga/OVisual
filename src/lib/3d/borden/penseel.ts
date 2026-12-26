export type Stift = CanvasRenderingContext2D;

/** Rechte balken: x, y, breed, hoog, ronding, in een vak van 100 bij 100. */
export type Balk = readonly [number, number, number, number, number?];

export const balken = (stift: Stift, lijst: readonly Balk[]) => {
  for (const [x, y, b, h, r = 0] of lijst) {
    stift.beginPath();
    stift.roundRect(x, y, b, h, r);
    stift.fill();
  }
};
export const lijn = (stift: Stift, dikte: number, punten: readonly (readonly [number, number])[]) => {
  stift.lineWidth = dikte;
  stift.beginPath();
  for (const [x, y] of punten) stift.lineTo(x, y);
  stift.stroke();
};
export const rond = (stift: Stift, x: number, y: number, r: number, vol = true) => {
  stift.beginPath();
  stift.arc(x, y, r, 0, Math.PI * 2);
  if (vol) stift.fill();
  else stift.stroke();
};

/** Uitsparing in de achtergrondkleur. */
export function gat(stift: Stift, achter: string, teken: () => void) {
  const voor = stift.fillStyle;
  stift.fillStyle = stift.strokeStyle = achter;
  teken();
  stift.fillStyle = stift.strokeStyle = voor;
}
