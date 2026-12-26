import { CATALOGUS } from '@/lib/3d/geluid/catalogus';
import { maakGeluid, type Geluid } from '@/lib/3d/geluid/maakGeluid';
import { KANALEN } from '@/lib/3d/geluid/mix/mengtafel';
import { rijdtBinnen, stationsomroepen, vertrekt, welkom, zoAankomst } from '@/lib/3d/geluid/omroep';
import type { Kortsoort, Lussoort, Ruimte, Treinfamilie } from '@/lib/3d/geluid/typen';
import { maakSamenspraak } from '@/lib/3d/geluid/stem/samenspraak';
import { maakVertrekgeluid } from '@/lib/3d/geluid/vertrekgeluid';
import { UITWISSELINGEN } from '@/gesprekken/kort/uitwisselingen';
import type { Vloersoort } from '@/lib/3d/wereld/typen';
import { maakEtappe, maakStop } from '@/lib/testdata';
import type { Vertrek } from '@/services/ov/types';

/** Verzonnen gegevens, alleen om te luisteren. */
function proefvertrek(extra: Partial<Vertrek>): Vertrek {
  const straks = new Date(Date.now() + 6 * 60_000).toISOString();
  return {
    rit: '1', naam: 'Intercity', vervoerder: 'NS', bestemming: 'Amsterdam C.', via: ['Den Haag HS', 'Leiden C.'], richting: null,
    gepland: straks, verwacht: straks, spoor: '1', spoorGewijzigd: false, vervalt: false, meldingen: [], reden: null,
    opStation: false, ...extra,
  };
}

const HIER = { x: 0, y: 0, z: 0 };
const paneel = document.createElement('div');

function groep(titel: string) {
  const vak = paneel.appendChild(document.createElement('fieldset'));
  vak.appendChild(document.createElement('legend')).textContent = titel;
  return (naam: string, doe: (knop: HTMLButtonElement) => void, uitleg = '') => {
    const knop = vak.appendChild(document.createElement('button'));
    knop.textContent = naam;
    knop.title = uitleg;
    knop.addEventListener('click', () => doe(knop));
  };
}

/** Knop die iets aan- en uitzet. */
function wissel(maak: () => () => void) {
  let stop: (() => void) | null = null;
  return (knop: HTMLButtonElement) => {
    if (stop) {
      stop();
      stop = null;
    } else stop = maak();
    knop.setAttribute('aria-pressed', String(stop !== null));
  };
}

function rijTrein(geluid: Geluid, familie: Treinfamilie, snelheid: (sec: number) => number) {
  const begin = performance.now();
  let [x, eerder] = [-260, begin];
  const verder = () => {
    const nu = performance.now();
    x += snelheid((nu - begin) / 1000) * ((nu - eerder) / 1000);
    eerder = nu;
    return x;
  };
  const weg = geluid.voegTreinToe({
    familie, kop: () => ({ x: verder(), y: 0, z: -5 }), staart: () => ({ x: x - 100, y: 0, z: -5 }),
    snelheid: () => snelheid((performance.now() - begin) / 1000),
  });
  setTimeout(weg, 60_000);
}

/** Remt af tot stilstand voor je neus, wacht even en vertrekt. */
const halte = (t: number) => (t < 21 ? Math.max(0, 24.5 - t * 1.17) : t < 30 ? 0 : Math.min(38, (t - 30) * 0.8));

/** Iemand loopt met een koffer van links naar rechts langs je. */
function koffermens(geluid: Geluid) {
  const [begin, id] = [performance.now(), Math.random()];
  const mens = () => ({ x: -14 + ((performance.now() - begin) / 1000) * 1.4, y: 0, z: -2 });
  const weg = geluid.volgMensen(() => [{ id, plek: mens, vloer: 'perron', koffer: true }]);
  setTimeout(weg, 22_000);
}

/** Conducteur, fluitje, piep en deuren op de echte tijdlijn, vanaf 18 seconden voor vertrek. */
function speelVertrek(geluid: Geluid) {
  const begin = performance.now();
  const vertrek = maakVertrekgeluid(geluid, {
    nog: () => 18 - (performance.now() - begin) / 1000,
    deuren: () => [-12, -4, 5, 13].map((x) => ({ x, y: 1, z: -3 })),
    conducteur: { plek: { x: 18, y: 1.6, z: -2 }, deur: { x: 19, y: 1, z: -3 } },
  });
  const klok = setInterval(() => vertrek.ververs(HIER), 30);
  setTimeout(() => clearInterval(klok), 19_000);
}

/** Rijdt een halve minuut heen en weer langs je. */
const heenEnWeer = (sec: number) => ({ x: 45 * Math.sin(sec / 4), y: 0, z: -6 });

/** Elk geluid uit de catalogus met een eigen knop; de uitleg verschijnt als je de knop aanwijst. */
function catalogusknoppen(geluid: Geluid) {
  const groepen = new Map<string, ReturnType<typeof groep>>();
  for (const [naam, { groep: titel, aard, uitleg, bij }] of Object.entries(CATALOGUS)) {
    if (aard === 'eigen') continue;
    if (!groepen.has(titel)) groepen.set(titel, groep(titel));
    const plek = { x: -2, y: 1, z: -2 };
    groepen.get(titel)!(naam, aard === 'kort' ? () => geluid.speel(naam as Kortsoort, plek) : wissel(() => {
      if (aard !== 'rijdend') return geluid.voegToe({ soort: naam as Lussoort, sterkte: 1, plek });
      const begin = performance.now();
      const sec = () => (performance.now() - begin) / 1000;
      return geluid.voegToe({ soort: naam as Lussoort, plek: () => heenEnWeer(sec()), sterkte: () => 11 * Math.abs(Math.cos(sec() / 4)) });
    }), `${uitleg}. Klinkt als: ${bij}.`);
  }
}

function wereldknoppen(geluid: Geluid) {
  const lussen: [string, Lussoort, number][] = [
    ['5 mensen', 'geroezemoes', 5], ['60 mensen', 'geroezemoes', 60], ['roltrap', 'roltrap', 1], ['liftmotor', 'liftmotor', 1],
    ['ventilatie', 'ventilatie', 1], ['koffer', 'koffer', 1.4], ['interieur 36 m/s', 'interieur', 36], ['interieur stil', 'interieur', 0],
  ];
  const lus = groep('Wereld');
  lussen.forEach(([naam, soort, sterkte]) => lus(naam, wissel(() => geluid.voegToe({ soort, sterkte, plek: { x: 3, y: 1, z: -3 } }))));
  lus('toren: drie uur', wissel(() => {
    const verschil = Date.parse('2026-12-26T14:00:00Z') - Date.now();
    return geluid.voegTorenToe({ x: 30, y: 60, z: -40 }, () => Date.now() + verschil);
  }));
  const stil = { regen: 0, wind: 0, daglicht: 0 };
  const weer = groep('Weer');
  const soorten = {
    stil, regen: { ...stil, regen: 0.9 }, miezer: { ...stil, regen: 0.2 }, wind: { ...stil, wind: 13 }, vogels: { ...stil, daglicht: 1 },
  };
  Object.entries(soorten).forEach(([naam, waarde]) => weer(naam, () => geluid.zetWeer(waarde)));
  const lopen = groep('Lopen');
  (['perron', 'hal', 'roltrap', 'trein'] satisfies Vloersoort[]).forEach((vloer) =>
    lopen(vloer, wissel(() => {
      geluid.zetSpeler({ snelheid: 1.5, vloer });
      return () => geluid.zetSpeler({ snelheid: 0, vloer: null });
    })));
}

function omroepknoppen(geluid: Geluid) {
  const omroep = groep('Omroep en gesprek');
  const laat = new Date(Date.now() + 14 * 60_000).toISOString();
  const etappe = maakEtappe(maakStop('Delft', '14:40'), maakStop('Leiden C.', '15:05'), { uitstapzijde: 'rechts' });
  omroep('binnenkomst', () => geluid.roepOm(rijdtBinnen(proefvertrek({}))));
  omroep('vertrek', () => geluid.roepOm(vertrekt(proefvertrek({}))));
  const bord = (extra: Partial<Vertrek>) => geluid.roepOm(...stationsomroepen([proefvertrek(extra)], Date.now()));
  omroep('vertraging', () => bord({ rit: '2', verwacht: laat, reden: 'storing' }));
  omroep('uitval', () => bord({ rit: '3', vervalt: true }));
  omroep('welkom (in trein)', () => geluid.roepOm(welkom(etappe)));
  omroep('aankomst (in trein)', () => geluid.roepOm({ ...zoAankomst(etappe, etappe.aankomst), tot: undefined }));
  omroep('gesprek met stemmen', () => {
    const praters = [
      { id: 'Bas', stem: 'man', mond: { x: -1, y: 1.6, z: -1.5 } },
      { id: 'Anna', stem: 'vrouw', mond: { x: 1, y: 1.6, z: -1.5 } },
    ] as const;
    const praat = maakSamenspraak(geluid, UITWISSELINGEN[0]!, praters, (regel) => console.info('zegt', regel?.tekst));
    const klok = setInterval(() => praat.ververs(0.05) || clearInterval(klok), 50);
  });
  ['Noor', 'Bram', 'Yara'].forEach((wie) =>
    omroep(wie, () => geluid.babbel('Hallo, weet jij of deze trein in Leiden stopt?', wie, { x: 1, y: 1.6, z: -1.5 })));
}

export function toon(canvas: HTMLCanvasElement) {
  canvas.remove();
  document.body.style.font = '16px system-ui';
  document.body.append(paneel);
  const geluid = maakGeluid();
  const ruimtes = groep('Ruimte');
  (['buiten', 'hal', 'ondergronds', 'trein'] satisfies Ruimte[]).forEach((ruimte) => ruimtes(ruimte, () => geluid.zetRuimte(ruimte)));
  const treinen = groep('Trein stopt en vertrekt');
  const families: Treinfamilie[] = ['sng', 'slt', 'flirt', 'icng', 'icm', 'virm', 'ddz'];
  families.forEach((familie) => treinen(familie, () => rijTrein(geluid, familie, halte)));
  treinen('voorbij', () => rijTrein(geluid, 'virm', () => 36));
  treinen('conducteur en deuren', () => speelVertrek(geluid));
  treinen('iemand met koffer', () => koffermens(geluid));
  catalogusknoppen(geluid);
  wereldknoppen(geluid);
  omroepknoppen(geluid);
  const volumes = groep('Volume (tik om te wisselen)');
  volumes('alles stil', () => geluid.instellingen.zetStil(!geluid.instellingen.stand().stil));
  KANALEN.forEach((kanaal) => volumes(kanaal, () =>
    geluid.instellingen.zetVolume(kanaal, geluid.instellingen.stand().volumes[kanaal] ? 0 : 0.8)));

  const stand = paneel.appendChild(document.createElement('pre'));
  geluid.bijOmroep((regel) => (stand.dataset.regel = regel ? `[${regel.plek}] ${regel.tekst}` : ''));
  let eerder = performance.now();
  const teken = (nu: number) => {
    geluid.ververs((nu - eerder) / 1000, HIER, 0);
    eerder = nu;
    const { lussen, kort, stemmen, bytes } = geluid.bezig();

    const geheugen = (bytes / 1e6).toFixed(1);
    const tellers = `doorlopend: ${lussen}  kort: ${kort}  stem: ${stemmen}  MB: ${geheugen}`;
    stand.textContent = `aan: ${geluid.actief()}  ${tellers}\n${stand.dataset.regel ?? ''}`;
    requestAnimationFrame(teken);
  };
  requestAnimationFrame(teken);
}
