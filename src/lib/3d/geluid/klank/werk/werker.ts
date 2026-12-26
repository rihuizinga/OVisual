import { maakKlank, type Klanknaam } from '../voorraad';

/** Draait los van het beeld: krijgt een naam, geeft de klank terug. */
self.onmessage = ({ data: naam }: MessageEvent<Klanknaam>) => {
  const golf = maakKlank(naam);
  self.postMessage([naam, golf], { transfer: [golf.buffer] });
};
