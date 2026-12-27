import './stijl.css';
import { SAMEN } from '../logica/drukte.ts';
import { naambord, uiterlijkVan } from '../tekening/rollen.ts';
import { type Hoop } from '../tekening/rommel.ts';
import type { Computer, Stand } from '../typen.ts';
import { keur } from '../logica/keuring.ts';
import { isNieuw } from '../logica/elders.ts';
import { prioSleutel } from '../logica/prio.ts';
import { voegSamen } from '../logica/vers.ts';
import { maakBordlijst } from './bordlijst.ts';
import { codeblok, dagboekregels } from './dagboek.ts';
import { maakGrafiek } from './grafiek.ts';
import { balktekst, veilig } from './onderdelen.ts';
import { agentPaneel, bordPaneel, laatjePaneel, type Paneel, rommelPaneel } from './panelen.ts';
import { leesMee, zoekDatabase } from './live/meelezen.ts';
import { maakVenster } from './live/venster.ts';
import { maakComputers } from './computers/bron.ts';
import { computerPaneel } from './computers/paneel.ts';
import { maakPriolijst } from './prio/lijst.ts';
import { maakOpslag } from './prio/opslag.ts';
import { type Beeld, maakToneel } from './toneel.ts';
import { wensenBlok } from './overzicht.ts';
import { verhalen } from './verhalen.ts';
import { maakVerbinding } from './verbinding.ts';
import { maakWandklok } from './wandklok.ts';

const vind = <T extends Element>(kiezer: string) => document.querySelector<T>(kiezer)!;
const [svg, zaal, venster, schuif, uitvoer, dagboek] = [
  vind<SVGSVGElement>('#kamer'),
  vind<HTMLElement>('#zaal'),
  vind<HTMLDialogElement>('#paneel'),
  vind<HTMLInputElement>('#schuif'),
  vind<HTMLElement>('#moment'),
  vind<HTMLElement>('#dagboek'),
];

const paneel = maakVenster(venster);
const NIEMAND: Paneel = { kop: 'Even weg', inhoud: '<p>Deze agent was toen nog niet begonnen.</p>' };
const toon = maakToneel(svg, maakBordlijst(vind('#bordlijst'), vind('#bordvoet')));
let stand: Stand = JSON.parse(vind('#stand').textContent!) as Stand;
let beeld: Beeld;
let speler: number | undefined;
let leestMee = false;

const laatste = () => stand.gebeurtenissen.length;
const isNu = () => Number(schuif.value) >= laatste();
const echtNu = () => (stand.bron === 'live' ? Date.now() : Date.parse(stand.gemaakt));
const moment = () => (isNu() ? echtNu() : Date.parse(stand.gebeurtenissen[Number(schuif.value)]!.tijd));

const terugblik = () => (isNu() ? undefined : moment());

/** Knoppen om code te bekijken; die zijn er alleen in de levende kamer. */
const knoppen = (pad: string, agent = '') => {
  if (!verbinding?.magKijken) return '';
  const knop = (soort: string, tekst: string) =>
    `<button type="button" class="klein" data-kijk="${soort}" data-pad="${veilig(pad)}" data-van="${veilig(agent)}">${tekst}</button>`;
  return `<p>${knop('bron', 'Bekijk de code')} ${knop('verschil', agent ? 'Bekijk wat er anders is' : 'Bekijk de laatste wijziging')}</p>`;
};

/** Nieuwe stand: wie terugkijkt in de tijd, blijft bij dezelfde gebeurtenis. De tijdlijn wordt alleen langer. */
function wissel(nieuw: Stand): void {
  const bij = isNu() ? undefined : stand.gebeurtenissen[Number(schuif.value)]!;
  stand = nieuw;
  schuif.max = String(laatste());
  const plek = bij ? stand.gebeurtenissen.findIndex(({ id }) => id === bij.id) : -1;
  schuif.value = bij ? String(plek < 0 ? eersteNa(bij.tijd) : plek) : schuif.max;
  teken();
  paneel.ververs();
}
const eersteNa = (tijd: string) =>
  Math.max(
    0,
    stand.gebeurtenissen.findIndex((g) => g.tijd >= tijd),
  );

/** Nieuws uit de database. Alleen wat klopt en nieuwer is, telt. */
function lees(gegevens: unknown): void {
  const vers = keur(gegevens, Date.now());
  if (!vers) return;
  leestMee = true;
  const nieuw = voegSamen(stand, vers);
  if (nieuw !== stand) wissel(nieuw);
  toonBalk();
}
const computers = maakComputers(() => {
  teken();
  paneel.ververs();
});
/** Van vroeger bewaren we geen metingen; bij terugkijken zijn de computers dus zonder gegevens. */
const metingen = () => (isNu() ? computers.lees(stand) : new Map<string, Computer>());
/** Wie op een computer werkt: verhuisde agents elk op hun eigen, de rest samen. */
const wieOp = (naam: string) =>
  beeld.standen
    .filter(({ rol, elders, taak }) => (elders || isNieuw(taak) ? rol === naam : naam === SAMEN))
    .map(({ rol }) => naambord(rol));
const verbinding = stand.bron === 'live' ? maakVerbinding(wissel) : undefined;
const grafiek = maakGrafiek(vind('#grafiek'));

/** De balk zegt eerlijk van wanneer de standen zijn, ook als de klok gewoon doorloopt. */
function toonBalk(): void {
  const tekst = balktekst(stand, terugblik(), Date.now(), leestMee);
  if (uitvoer.textContent === tekst) return;
  uitvoer.textContent = tekst;
  schuif.setAttribute('aria-valuetext', tekst);
}
const klok = maakWandklok(svg, terugblik, toonBalk);

function teken(): void {
  const nu = moment();
  beeld = toon(computers.metEigen(stand), nu, isNu(), { metingen: metingen(), gelezen: terugblik() ?? Date.now() });
  klok.zet();
  toonBalk();
  vind('#verhalen').innerHTML = verhalen(stand.verslagen, nu);
  vind('#wensen').innerHTML = wensenBlok(stand.wensen, nu, terugblik() ?? Date.now());
  dagboek.innerHTML = dagboekregels(stand.gebeurtenissen.slice(0, isNu() ? undefined : Number(schuif.value) + 1));
  grafiek(stand);
}

const lijsten = new Map<string, ReturnType<typeof maakPriolijst>>();
const opslag = maakOpslag(() => lijsten.forEach(({ teken: tekenLijst }) => tekenLijst()));
/** Elke agent houdt één lijst zolang de pagina open is; zo stoort nieuws nooit tijdens het slepen of typen. */
function priolijst(rol: string): HTMLElement {
  if (!lijsten.has(rol)) lijsten.set(rol, maakPriolijst(prioSleutel(rol), uiterlijkVan(rol).naam, opslag));
  const lijst = lijsten.get(rol)!;
  lijst.zetTaken(stand.prio.find((deze) => deze.rol === rol)?.taken ?? []);
  return lijst.vak;
}

function kies(doel: Element): void {
  const knoop = doel.closest<SVGElement>('[data-agent],[data-laatje],[data-hoop],[data-soort],[data-bord],[data-computer]');
  if (!knoop) return;
  const { agent, laatje, hoop, soort, computer } = knoop.dataset;
  const werk = () => beeld.standen.find(({ rol }) => rol === agent);
  const problemen = () => beeld.hopen.find(({ sleutel }: Hoop) => sleutel === hoop)?.problemen ?? [];
  if (agent) {
    if (werk())
      paneel.open(() =>
        werk() ? { ...agentPaneel(stand, werk()!, [moment(), terugblik() ?? Date.now()], knoppen), midden: priolijst(agent) } : NIEMAND,
      );
  } else if (laatje) paneel.open(() => laatjePaneel(stand, laatje, moment(), knoppen));
  else if (hoop) paneel.open(() => rommelPaneel(problemen(), knoppen));
  else if (computer)
    paneel.open(() => {
      const vak = beeld.computers.find(({ naam }) => naam === computer) ?? { naam: computer, soort: 'leeg' };
      return computerPaneel(vak, metingen().get(computer), wieOp(computer), terugblik() ?? Date.now());
    });
  else if (soort)
    paneel.open(() =>
      rommelPaneel(
        beeld.problemen.filter((p) => p.soort === soort),
        knoppen,
      ),
    );
  else paneel.open(() => bordPaneel(stand, beeld.standen, [moment(), terugblik() ?? Date.now()]));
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

async function kijk({ kijk: soort, pad, van }: DOMStringMap): Promise<void> {
  const tekst = await verbinding!.haal(soort as 'bron' | 'verschil', pad!, van ?? '');
  paneel.open(() => ({
    kop: pad!.split('/').at(-1)!,
    inhoud: `<p class="leeg">${veilig(pad!)}</p>${codeblok(tekst, soort === 'verschil')}`,
  }));
}

venster.addEventListener('click', ({ target }) => {
  const knop = (target as Element).closest<HTMLElement>('[data-kijk]');
  if (knop) void kijk(knop.dataset);
});
zaal.addEventListener('click', ({ target }) => kies(target as Element));
zaal.addEventListener('keydown', (toets) => {
  if (toets.key !== 'Enter' && toets.key !== ' ') return;
  // Op de lijst zelf schuift de spatiebalk; op de knop eronder doet de browser het werk.
  if (!(toets.target as Element).matches('svg *')) return;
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
// Ook zonder nieuws moet zichtbaar worden dat iemand stil is.
setInterval(() => {
  if (isNu()) teken();
}, 30_000);

schuif.max = String(laatste());
schuif.value = schuif.max;
teken();
klok.begin();
if (stand.bron === 'live') {
  opslag.verbind(null);
  setInterval(() => {
    if (isNu()) teken();
  }, 15_000);
} else
  void zoekDatabase().then((db) => {
    opslag.verbind(db);
    if (!db) return;
    leesMee(db, lees);
    computers.luister(db);
  });
document.documentElement.dataset.klaar = 'ja';
