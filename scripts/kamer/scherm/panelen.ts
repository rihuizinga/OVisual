import { laatjeVan } from '../laatjes.ts';
import { aantalVan } from '../logica/inkorten.ts';
import { opBordvolgorde } from '../logica/bordstand.ts';
import { geleden } from '../logica/klok.ts';
import { isNieuw } from '../logica/elders.ts';
import { klokTijd, rommelOp, type Werkstand } from '../logica/status.ts';
import { naambord, uiterlijkVan } from '../tekening/rollen.ts';
import { type Boek, type Gebeurtenis, ONBEKEND, type Probleem, type Stand, type Taak } from '../typen.ts';
import { blok, datum, feiten, lijst, meer, pad, probleemKort, ROMMELNAAM, veilig, wie } from './onderdelen.ts';
import { overzichtBlok, wensenBlok } from './overzicht.ts';
import { vertelling } from './vertelling.ts';

export interface Paneel {
  kop: string;
  inhoud: string;
  /** Komt na het deel dat de aanroeper er zelf tussen zet, zoals de prioriteiten. */
  onder?: string;
  midden?: HTMLElement;
}
/** `agent`: bekijk diens eigen versie in plaats van de hoofdversie. */
export type Knoppen = (bestand: string, agent?: string) => string;
const MAX = 12;

const uitslag = ({ geslaagd, mislukt }: { geslaagd: number; mislukt: number }) => `${geslaagd} geslaagd, ${mislukt} mislukt`;

function toetsregels(stand: Stand, taak: Taak, moment: number): string[] {
  return stand.gebeurtenissen
    .filter(({ agent, soort, tijd }) => agent === taak.id && soort === 'toets' && Date.parse(tijd) <= moment)
    .slice(-6)
    .reverse()
    .map(({ tijd, toetsuitslag, status }) => {
      const tekst = toetsuitslag
        ? uitslag(toetsuitslag)
        : status === 'fout'
          ? 'gaf een fout'
          : status === 'loopt'
            ? 'loopt nog'
            : 'uitslag onbekend';
      return `${klokTijd(tijd)}: ${tekst}`;
    });
}

const zonderKop = (zin: string) => zin.replace('Werk bewaard: ', '');

function werkblokken(taak: Taak, eigen: Gebeurtenis[], moment: number, knoppen: Knoppen): string {
  const bestanden = taak.wijzigingen.filter(({ tijd }) => Date.parse(tijd) <= moment).sort((a, b) => b.tijd.localeCompare(a.tijd));
  const commits = eigen.filter(({ soort }) => soort === 'commit').reverse();
  const regels = bestanden.slice(0, MAX).map(({ pad: bestand, soort, regels: aantal, bewaard }) => {
    const stand = `${soort}, ${aantal} regels${bewaard ? '' : ', nog niet bewaard'}`;
    return `${pad(bestand)} <small>${stand}</small>${knoppen(bestand, taak.id)}`;
  });
  const bewaard = commits.slice(0, 8).map(({ tijd, omschrijving }) => `${klokTijd(tijd)} ${veilig(zonderKop(omschrijving))}`);
  return (
    blok(
      'Veranderde bestanden',
      lijst(regels, 'Nog geen.') + meer(bestanden.length + (taak.meer ?? 0), Math.min(MAX, bestanden.length)),
    ) + blok('Bewaard werk', lijst(bewaard, 'Nog niets bewaard.'))
  );
}

export function agentPaneel(stand: Stand, werk: Werkstand, [moment, gelezen]: [number, number], knoppen: Knoppen): Paneel {
  const { taak, rol } = werk;
  const eigen = stand.gebeurtenissen.filter(({ agent, tijd }) => agent === taak.id && Date.parse(tijd) <= moment);
  const rommel = rommelOp(stand, moment);
  const samen = rommel.filter(({ soort, id }) => soort === 'botsing' && id.slice('botsing:'.length).split('+').includes(rol));
  const klaar = stand.taken.filter((t) => t.rol === rol && t.klaar).map(({ omschrijving }) => veilig(omschrijving));
  const eigenRommel = rommel.filter((p) => p.rol === rol);
  const laatste = eigen
    .slice(-8)
    .reverse()
    .map(({ tijd, omschrijving }) => `${klokTijd(tijd)} ${veilig(omschrijving)}`);
  const verteld = vertelling(stand, rol, moment, gelezen);
  const rommellijst = lijst(eigenRommel.slice(0, MAX).map(probleemKort), 'Geen gemeten.') + meer(aantalVan(eigenRommel), MAX);
  const kern: [string, string][] = [
    ['Taak', taak.omschrijving],
    ['Nu', werk.zin],
    ['Laatste teken', datum(werk.laatst)],
    ['Op het bord', werk.bord],
  ];
  return {
    kop: naambord(rol),
    inhoud: `<p class="taak"><i style="background:${uiterlijkVan(rol).kleur}"></i>${veilig(uiterlijkVan(rol).vak)}</p>
      ${werk.elders ? `<p class="leeg">Werkt op een eigen computer. Laatst gehoord ${geleden(werk.laatst, gelezen)}.</p>` : ''}
      ${isNieuw(taak) ? '<p class="leeg">Begint net. Er is nog niets van deze agent zelf gehoord.</p>' : verteld.nu}`,
    onder: `${wensenBlok(stand.wensen, moment, gelezen, rol)}${verteld.rest}
      <details class="techniek"><summary>Voor ontwikkelaars</summary>${feiten(kern)}${werkblokken(taak, eigen, moment, knoppen)}
      ${blok('Controles', lijst(toetsregels(stand, taak, moment), 'Nog geen controle gezien.'))}
      ${blok('Rommel in het eigen werk', rommellijst)}
      ${blok('Let op bij samenvoegen', lijst(samen.map(probleemKort), 'Niemand anders werkt in dezelfde bestanden.'))}
      ${blok('Afgeronde taken', lijst(klaar, 'Nog geen.'))}${blok('Laatste handelingen', lijst(laatste, 'Geen.'))}</details>`,
  };
}

function boekregel(boek: Boek, stand: Stand, rommel: Probleem[], extra: string): string {
  const bezig = stand.taken.filter(({ samengevoegd, wijzigingen }) => !samengevoegd && wijzigingen.some((w) => w.pad === boek.pad));
  const eigen = rommel.filter(({ bestand }) => bestand === boek.pad);
  const naam = boek.pad.split('/').slice(-2).join('/');
  const merk = [
    bezig.length ? `<b class="bezig">${veilig(bezig.map(({ rol }) => rol).join(' en '))}</b>` : '',
    eigen.length ? `${eigen.length} ⚠` : '',
  ];
  return `<details><summary>${veilig(naam)} <small>${boek.regels} regels ${merk.filter(Boolean).join(' ')}</small></summary>
    ${feiten([
      ['Plek', boek.pad],
      ['Laatste wijziging', boek.commit ? `${datum(boek.commit.tijd)}: ${boek.commit.onderwerp}` : 'onbekend'],
      ['Keer veranderd', String(boek.commits)],
      ['Wordt nu bewerkt door', bezig.map(({ rol }) => rol).join(', ') || 'niemand'],
      ['Eigen test', boek.toets ?? (boek.soort === 'code' ? 'nee' : 'niet nodig')],
      ['Gebruikt', namen(boek.importeert, 'geen andere bestanden')],
      ['Gebruikt door', namen(boek.gebruiktDoor, 'niemand')],
    ])}
    ${eigen.length ? lijst(eigen.map(probleemKort), '') : ''}${extra}</details>`;
}
const kort = (bestand: string) => bestand.split('/').at(-1)!;
const namen = (paden: string[] | null, leeg: string) => (paden ? paden.map(kort).join(', ') || leeg : 'nog niet bekend');

export function laatjePaneel(stand: Stand, naam: string, moment: number, knoppen: Knoppen): Paneel {
  const laatje = stand.laatjes.find((l) => l.naam === naam)!;
  const rommel = rommelOp(stand, moment).filter(({ bestand }) => laatjeVan(bestand) === naam);
  const [code, rest] = [laatje.boeken.filter(({ soort }) => soort === 'code'), laatje.boeken.filter(({ soort }) => soort !== 'code')];
  const nieuw = stand.taken
    .filter(({ samengevoegd }) => !samengevoegd)
    .flatMap(({ rol, wijzigingen }) =>
      wijzigingen
        .filter((w) => w.soort === 'nieuw' && laatjeVan(w.pad) === naam && Date.parse(w.tijd) <= moment)
        .map((w) => `${pad(w.pad)} <small>${w.regels} regels, door ${veilig(rol)}</small> ${knoppen(w.pad)}`),
    );
  const teken = (boeken: Boek[]) =>
    boeken.map((boek) => boekregel(boek, stand, rommel, knoppen(boek.pad))).join('') || '<p class="leeg">Leeg.</p>';
  const aantal = laatje.volste === 1 ? '1 bestand' : `${laatje.volste} bestanden`;
  return {
    kop: `Laatje ${naam}`,
    inhoud: `<p>${veilig(laatje.uitleg)}. ${aantal} in de volste map; tot 15 is overzichtelijk.</p>
      ${blok('Nieuw, nog niet in de hoofdversie', lijst(nieuw.slice(0, 30), 'Niets nieuws.') + meer(nieuw.length, 30))}
      ${blok('Boeken', teken(code))}
      ${laatje.meer ? `<p class="leeg">Lijst ingekort: nog ${laatje.meer} bestanden.</p>` : ''}
      ${rest.length ? blok('Tests, stijl en gegevens', teken(rest)) : ''}`,
  };
}

export function rommelPaneel(problemen: Probleem[], knoppen: Knoppen): Paneel {
  const [eerste] = problemen;
  const kop = eerste ? ROMMELNAAM[eerste.soort] : 'Opgeruimd';
  return {
    kop,
    inhoud:
      problemen
        .slice(0, 40)
        .map(
          (p) => `<article>${probleemKort(p)}
      ${feiten([
        ['Sinds', datum(p.eerstGezien)],
        ['Agent', wie(p.rol)],
        ['Laatste wijziging hier', p.commit ?? 'onbekend'],
        ['Wat helpt', p.advies],
        ['Stand', p.opgelostOp ? `opgelost op ${datum(p.opgelostOp)}` : 'nog open'],
        ['Zit in', p.rol === ONBEKEND ? 'de hoofdversie' : 'werk dat nog niet is samengevoegd'],
      ])}${knoppen(p.bestand)}</article>`,
        )
        .join('') + meer(problemen.length, 40) || '<p>Dit ligt er niet meer.</p>',
  };
}

const GITHUB = {
  goed: 'De hoofdversie is goedgekeurd door de controle op GitHub.',
  fout: 'De controle op GitHub keurde de hoofdversie af.',
  loopt: 'GitHub controleert de hoofdversie nu. Sinds:',
};

/** Een controle kan ouder zijn dan de rest van de stand; daarom staat er altijd bij wanneer die was. */
function controlezin({ controle, github }: Stand): string {
  const regels = github ? `<p>${GITHUB[github.uitslag]} Versie ${veilig(github.versie)}, ${datum(github.tijd)}.</p>` : '';
  if (!controle) return regels || '<p class="leeg">Er is geen verse uitslag van de hoofdversie van nu.</p>';
  const { tijd, toetsen, typefouten, lintfouten } = controle;
  const tests = toetsen ? `${toetsen.geslaagd} tests goed, ${toetsen.mislukt} mislukt` : 'tests onbekend';
  const aantal = (fouten: number | null) => fouten ?? 'onbekend aantal';
  return `${regels}<p>${datum(tijd)}: ${tests}, ${aantal(typefouten)} typefouten en ${aantal(lintfouten)} afspraken niet gevolgd.</p>`;
}

const nakijkblok = ({ nagekeken = [] }: Stand): string =>
  nagekeken.length === 0
    ? ''
    : blok(
        'Wordt nagekeken',
        `<p class="leeg">Dit is klaar en gaat na een controle op GitHub naar de hoofdversie.</p>${lijst(
          nagekeken.map(({ tijd, onderwerp }) => `${veilig(onderwerp)} <small>${datum(tijd)}</small>`),
          '',
        )}`,
      );

export function bordPaneel(stand: Stand, standen: Werkstand[], [moment, gelezen]: [number, number]): Paneel {
  const nu = opBordvolgorde(standen).map(
    ({ rol, taak, bord, laatst }) => `<b>${veilig(rol)}</b>: ${veilig(taak.omschrijving)}
    <span class="status">${bord}</span><br><small>Laatste teken ${datum(laatst)}</small>`,
  );
  const eerder = stand.taken
    .filter((taak) => taak.klaar && !standen.some((s) => s.taak.id === taak.id))
    .map(
      ({ rol, omschrijving, laatsteTeken }) =>
        `<b>${veilig(rol)}</b>: ${veilig(omschrijving)} <small>klaar op ${datum(laatsteTeken)}</small>`,
    );
  const kort = stand.ingekort
    ? '<p class="leeg">Er is veel nieuws. Daarom zijn sommige lijsten ingekort; de aantallen kloppen wel.</p>'
    : '';
  const uitleg = `${kort}<p class="leeg">"Klaar" betekent: werk ingeleverd. "Vraag aan jou": alleen jij kunt dit beslissen.
    "Werkt, lang geen verslag": wel aan het werk, maar al twee uur niets verteld.
    "Uit": die computer staat uit. "Onbekend": we zien geen enkel teken meer.</p>`;
  return {
    kop: 'Vertrekbord',
    inhoud:
      overzichtBlok(stand.overzicht, moment, gelezen) +
      blok('Taken', lijst(nu, 'Nog geen taken.')) +
      uitleg +
      nakijkblok(stand) +
      blok('Laatste controle', controlezin(stand)) +
      blok('Eerder afgerond', lijst(eerder, 'Nog geen.')),
  };
}
