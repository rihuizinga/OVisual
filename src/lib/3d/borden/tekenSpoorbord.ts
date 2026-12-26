export const NS_BLAUW = '#003082';
export const BORDLETTER = '"Open Sans", "Noto Sans", system-ui, sans-serif';

/** Vierkant perronbord zoals op Nederlandse stations: wit, blauwe hoek, "spoor" en het nummer. */
export function tekenSpoorbord(stift: CanvasRenderingContext2D, nummer: string, [x, y, maat]: [number, number, number], woord = 'spoor') {
  const deel = maat / 100;
  stift.save();
  stift.translate(x, y);
  stift.scale(deel, deel);
  // Net geen vol wit: anders gaat het bord in het donker gloeien.
  stift.fillStyle = '#e8eaee';
  stift.fillRect(0, 0, 100, 100);
  stift.fillStyle = '#1d4fae';
  stift.fillRect(0, 0, 20, 20);
  stift.textAlign = 'left';
  stift.textBaseline = 'alphabetic';
  stift.font = `700 17px ${BORDLETTER}`;
  stift.fillText(woord, 26, 19);
  stift.textAlign = 'center';
  stift.font = `700 ${nummer.length > 2 ? 46 : 62}px ${BORDLETTER}`;
  stift.fillText(nummer, 52, 84, 88);
  stift.restore();
}
