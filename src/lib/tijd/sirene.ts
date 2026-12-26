const DUUR_S = 12;

/** Zacht nagemaakt loeien van een sirene. Geeft terug hoe je het stopt. */
export function speelSirene(bijEind: () => void): () => void {
  const geluid = new AudioContext();
  const toon = geluid.createOscillator();
  const sterkte = geluid.createGain();
  toon.type = 'triangle';
  sterkte.gain.value = 0.08;
  toon.frequency.setValueAtTime(220, geluid.currentTime);
  for (let s = 0; s < DUUR_S; s += 4) {
    toon.frequency.linearRampToValueAtTime(420, geluid.currentTime + s + 2);
    toon.frequency.linearRampToValueAtTime(220, geluid.currentTime + s + 4);
  }
  toon.connect(sterkte).connect(geluid.destination);
  toon.start();
  toon.stop(geluid.currentTime + DUUR_S);
  toon.onended = () => {
    void geluid.close();
    bijEind();
  };
  return () => toon.stop();
}
