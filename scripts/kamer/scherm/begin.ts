import './stijl.css';
import { klokTijd } from '../logica/status.ts';
import { type Hoop } from '../tekening/rommel.ts';
import type { Stand } from '../typen.ts';
import { datum, veilig } from './onderdelen.ts';
import { agentPaneel, bordPaneel, laatjePaneel, type Paneel, rommelPaneel } from './panelen.ts';
import { type Beeld, maakToneel } from './toneel.ts';

const vind = <T extends Element>(kiezer: string) => document.querySelector<T>(kiezer)!;
const [svg, venster, schuif, uitvoer, dagboek] = [
  vind<SVGSVGElement>('#kamer'),
  vind<HTMLDialogElement>('#paneel'),
  vind<HTMLInputElement>('#schuif'),
  vind<HTMLElement>('#moment'),
  vind<HTMLElement>('#dagboek'),
];

const toon = maakToneel(svg);
const stand: Stand = JSON.parse(vind('#stand').textContent!) as Stand;
let beeld: Beeld;
let speler: number | undefined;

const laatste = () => stand.gebeurtenissen.length;
const isNu = () => Number(schuif.value) >= laatste();
const echtNu = () => (stand.bron === 'live' ? Date.now() : Date.parse(stand.gemaakt));
const moment = () => (isNu() ? echtNu() : Date.parse(stand.gebeurtenissen[Number(schuif.value)]!.tijd));
const geenKnoppen = () => '';

const fout = (status: string) => (status === 'fout' ? ' <em>gaf een fout</em>' : '');

function teken(): void {
  const nu = moment();
  beeld = toon(stand, nu, isNu());
  const tijd = datum(new Date(nu).toISOString());
  const kopNu = stand.bron === 'live' ? 'Nu' : 'Foto van';
  uitvoer.textContent = `${isNu() ? kopNu : 'Terug naar'} ${tijd}`;
  schuif.setAttribute('aria-valuetext', uitvoer.textContent);
  const eerder = stand.gebeurtenissen
    .slice(0, isNu() ? undefined : Number(schuif.value) + 1)
    .slice(-40)
    .reverse();
  dagboek.innerHTML = eerder
    .map(
      ({ tijd: t, rol, omschrijving, status }) =>
        `<li><time>${klokTijd(t)}</time> <b>${veilig(rol)}</b> ${veilig(omschrijving)}${fout(status)}</li>`,
    )
    .join('');
}

function open({ kop, inhoud }: Paneel): void {
  venster.querySelector('h2')!.textContent = kop;
  venster.querySelector('.inhoud')!.innerHTML = inhoud;
  if (!venster.open) venster.showModal();
  venster.scrollTop = 0;
}

function kies(doel: Element): void {
  const knoop = doel.closest<SVGElement>('[data-agent],[data-laatje],[data-hoop],[data-soort],[data-bord]');
  if (!knoop) return;
  const { agent, laatje, hoop, soort } = knoop.dataset;
  const werk = beeld.standen.find(({ rol }) => rol === agent);
  if (werk) open(agentPaneel(stand, werk, moment()));
  else if (laatje) open(laatjePaneel(stand, laatje, moment(), geenKnoppen));
  else if (hoop) open(rommelPaneel(beeld.hopen.find(({ sleutel }: Hoop) => sleutel === hoop)?.problemen ?? [], geenKnoppen));
  else if (soort)
    open(
      rommelPaneel(
        beeld.problemen.filter((p) => p.soort === soort),
        geenKnoppen,
      ),
    );
  else open(bordPaneel(stand, beeld.standen));
}

function stop(): void {
  clearInterval(speler);
  speler = undefined;
  vind('#speel').textContent = 'Speel af';
}

function speel(): void {
  if (speler) return stop();
  if (isNu()) schuif.value = String(Math.max(0, laatste() - 300));
  vind('#speel').textContent = 'Stop';
  speler = window.setInterval(() => {
    schuif.value = String(Number(schuif.value) + 1);
    teken();
    if (isNu()) stop();
  }, 220);
}

svg.addEventListener('click', ({ target }) => kies(target as Element));
svg.addEventListener('keydown', (toets) => {
  if (toets.key !== 'Enter' && toets.key !== ' ') return;
  toets.preventDefault();
  kies(toets.target as Element);
});
venster.addEventListener('click', ({ target }) => {
  if (target === venster) venster.close();
});
vind('#speel').addEventListener('click', speel);
vind('#nu').addEventListener('click', () => {
  stop();
  schuif.value = schuif.max;
  teken();
});
schuif.addEventListener('input', () => {
  stop();
  teken();
});
addEventListener('resize', teken);

schuif.max = String(laatste());
schuif.value = schuif.max;
teken();
document.documentElement.dataset.klaar = 'ja';
