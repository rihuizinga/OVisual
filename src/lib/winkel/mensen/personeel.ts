import type { Stand } from '../../3d/wereld/typen';
import type { Winkelruimte, Winkelstap } from './stap';

/** Iemand die in de winkel werkt. De eerste blijft bij een toonbank staan; de rest vult bij en maakt schoon. */
export interface Medewerker {
  id: string;
  /** Vaste plek, als nummer in `plekken.personeel`. */
  post: number;
  toeval: () => number;
  bezig: { vak: string; stap: 'open' | 'vul' } | null;
  /** Stappen sinds de laatste keer poetsen. */
  sindsPoets: number;
}

const PER_KEER = 3;

export const maakMedewerker = (id: string, post: number, toeval: () => number = Math.random): Medewerker =>
  ({ id, post, toeval, bezig: null, sindsPoets: 0 });

function vulBij(medewerker: Medewerker, { staat, vakken }: Winkelruimte): Winkelstap | null {
  const { bezig, id } = medewerker;
  const vak = bezig?.vak ?? staat.voorraad.leegste();
  const plek = vakken.find((een) => een.id === vak);
  if (!vak || !plek || !staat.plaatsen.claim(id, plek.sta)) return null;
  if (!bezig) {
    medewerker.bezig = { vak, stap: plek.deur ? 'open' : 'vul' };
    return { naam: 'nieuwe spullen halen', doel: plek.sta, gebaar: 'kijken', duur: 0.8 };
  }
  if (bezig.stap === 'open') {
    medewerker.bezig = { vak, stap: 'vul' };
    return { naam: 'deur openen', doel: null, gebaar: 'drukken', duur: 0.8, doe: () => plek.deur && staat.openDeur(plek.deur) };
  }
  return {
    naam: 'bijvullen', doel: null, gebaar: 'pakken', duur: 1.6,
    doe() {
      if (plek.deur) staat.deuren.open(plek.deur);
      staat.voorraad.vulBij(vak, PER_KEER);
      if (staat.voorraad.aantal(vak) >= staat.voorraad.ruimte(vak)) medewerker.bezig = null;
    },
  };
}

function poets(medewerker: Medewerker, { staat, plekken, vakken, zelfscan }: Winkelruimte): Winkelstap | null {
  const vrij = zelfscan ? plekken.kassa.filter((_, i) => staat.kassas[i]!.stand().wie === null) : [];
  const doelen = [...vrij, ...vakken.filter(({ deur }) => deur).map(({ sta }) => sta)];
  const doel = doelen[Math.floor(medewerker.toeval() * doelen.length)];
  if (!doel || !staat.plaatsen.claim(medewerker.id, doel)) return null;
  medewerker.sindsPoets = 0;
  return { naam: 'schoonmaken', doel, gebaar: 'schoonmaken', duur: 3 + medewerker.toeval() * 3 };
}

/** Aan de binnenkant van het poortje, een stap achter wie daar naar buiten wil. */
const binnenPoort = (poort: Stand): Stand =>
  ({ ...poort, x: poort.x - Math.sin(poort.hoek) * 0.9, z: poort.z + Math.cos(poort.hoek) * 0.9 });

/** Eerst helpen wie vastzit, dan bijvullen, dan poetsen, en anders klaarstaan. */
export function volgendePersoneelsstap(medewerker: Medewerker, winkel: Winkelruimte): Winkelstap {
  const { staat, plekken } = winkel;
  const vast = !winkel.zelfscan && medewerker.post === 0;
  const hulp = staat.hulpNodig();
  if (hulp && medewerker.post === 0) {
    medewerker.bezig = null;
    const doel = vast ? null : plekken.poort && binnenPoort(plekken.poort);
    return { naam: 'helpen', doel, gebaar: 'praten', duur: 2.5, doe: () => void staat.help(hulp) };
  }
  if (!vast) {
    medewerker.sindsPoets++;
    const klus = (medewerker.sindsPoets > 12 && !medewerker.bezig && poets(medewerker, winkel)) || vulBij(medewerker, winkel);
    if (klus) return klus;
  }
  medewerker.bezig = null;
  staat.plaatsen.los(medewerker.id);
  const bezig = staat.bereiding.nu();
  return {
    naam: bezig ? 'klaarmaken' : 'klaarstaan', doel: plekken.personeel[medewerker.post] ?? null,
    gebaar: bezig ? 'pakken' : 'staan', duur: 2 + medewerker.toeval() * 2,
  };
}
