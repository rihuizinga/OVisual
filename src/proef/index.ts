// Proefbank: bekijk één onderdeel los van de app via /proef.html?stuk=<naam>. Alleen bij het ontwikkelen; komt niet online.
const stukken = import.meta.glob<{ toon: (canvas: HTMLCanvasElement) => unknown }>(['./*.ts', '!./index.ts']);
const stuk = new URLSearchParams(location.search).get('stuk') ?? '';
const laad = stukken[`./${stuk}.ts`];

if (laad) {
  const canvas = document.body.appendChild(document.createElement('canvas'));
  void laad().then(({ toon }) => toon(canvas));
} else {
  document.body.textContent = `Kies een stuk: ${Object.keys(stukken).join(', ')}`;
}
