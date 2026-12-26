// Proefbank: bekijk één onderdeel los van de app via /proef.html?stuk=<naam>. Alleen bij het ontwikkelen; komt niet online.
const stukken = import.meta.glob<{ toon: (canvas: HTMLCanvasElement) => unknown }>(['./*.ts', './mensen/*.ts', '!./index.ts']);
const naam = (pad: string) => pad.split('/').at(-1)!.replace('.ts', '');
const stuk = new URLSearchParams(location.search).get('stuk') ?? '';
const laad = Object.entries(stukken).find(([pad]) => naam(pad) === stuk)?.[1];

if (laad) {
  const canvas = document.body.appendChild(document.createElement('canvas'));
  void laad().then(({ toon }) => toon(canvas));
} else {
  document.body.textContent = `Kies een stuk: ${Object.keys(stukken).map(naam).join(', ')}`;
}
