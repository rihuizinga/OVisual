/** jsdom kent `showModal` en `close` niet. Hier doen ze genoeg om te zien of een venster open is. */
export function zetVensters() {
  HTMLDialogElement.prototype.showModal = function toon() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function sluit() {
    this.open = false;
  };
}
