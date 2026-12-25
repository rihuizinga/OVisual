import { kat, KLEREN, plaats, plant, prop, raam, STOFFEN } from './figuren.ts';
import { LAATJE_VOL, MAX_BREEDTE, MAX_FUNCTIE, type Kamer, type Laatje } from './meet.ts';

const [BREEDTE, HOOGTE] = [1080, 1440];
const VLOER = 800;
const ONDERSCHRIFT = 1232;
const KAST = { x: 50, y: 232, kolommen: 3, laatjeBreed: 320, laatjeHoog: 142 };
const OPENING = 58;
const SPEELRUIMTE = 24;

/** Vaste reeks "toevallige" getallen, zodat dezelfde code dezelfde kamer geeft. */
function maakToeval(zaad: number) {
  let stand = zaad;
  return (van: number, tot: number) => {
    stand = (stand * 16807) % 2147483647;
    return van + ((tot - van) * stand) / 2147483647;
  };
}
type Toeval = ReturnType<typeof maakToeval>;

const tekst = (inhoud: string, x: number, y: number, maat: number, extra = '') =>
  `<text x="${x}" y="${y}" font-size="${maat}" ${extra}>${inhoud}</text>`;

function achtergrond(): string {
  const planken = [840, 892, 958, 1040, 1136].map((y) => `<path d="M0 ${y} H${BREEDTE}" stroke="#b9824d" stroke-width="3"/>`);
  return `
    <rect width="${BREEDTE}" height="${VLOER}" fill="#d9e4f7"/>
    <rect y="${VLOER}" width="${BREEDTE}" height="${ONDERSCHRIFT - VLOER}" fill="#d49b62"/>
    ${planken.join('')}
    <rect y="${VLOER - 26}" width="${BREEDTE}" height="26" fill="#ffffff"/>
    <ellipse cx="${BREEDTE / 2}" cy="1040" rx="430" ry="140" fill="#003082"/>
    <ellipse cx="${BREEDTE / 2}" cy="1040" rx="394" ry="118" fill="none" stroke="#ffc917" stroke-width="12"/>`;
}

/** Elk bestand is een opgevouwen stapeltje; wat niet past, puilt eruit. */
function inhoudVan({ bestanden }: Laatje, breed: number, toeval: Toeval): { binnen: string; eruit: string } {
  const stuk = (breed - SPEELRUIMTE * 2) / LAATJE_VOL;
  const extra = Math.max(0, bestanden - LAATJE_VOL);
  const stapel = Array.from({ length: Math.min(bestanden, LAATJE_VOL) }, (_, i) => {
    const hoog = toeval(30, 44);
    const kleur = STOFFEN[i % STOFFEN.length];
    return `<rect x="${SPEELRUIMTE + i * stuk}" y="${OPENING - hoog}" width="${stuk - 2}" height="${hoog + 6}" rx="5" fill="${kleur}"/>`;
  });
  const teveel = Array.from({ length: extra }, (_, i) => {
    const kleren = KLEREN[i % KLEREN.length]!(STOFFEN[(i * 3) % STOFFEN.length]!);
    const x = SPEELRUIMTE + 24 + ((breed - SPEELRUIMTE * 2 - 48) * i) / Math.max(1, extra - 1);
    return plaats(kleren, x, OPENING - toeval(24, 40), toeval(-50, 50), 0.55);
  });
  return { binnen: stapel.join(''), eruit: teveel.join('') };
}

function kast(laatjes: Laatje[], toeval: Toeval): string {
  const { x, y, kolommen, laatjeBreed, laatjeHoog } = KAST;
  const rijen = Math.ceil(laatjes.length / kolommen);
  const [breed, hoog] = [kolommen * laatjeBreed + 20, rijen * laatjeHoog + 20];
  const delen = laatjes.map((laatje, i) => {
    const plek = `translate(${x + 10 + (i % kolommen) * laatjeBreed} ${y + 10 + Math.floor(i / kolommen) * laatjeHoog})`;
    const { binnen, eruit } = inhoudVan(laatje, laatjeBreed, toeval);
    const vol = laatje.bestanden > LAATJE_VOL;
    const stand = laatje.bestanden === 0 ? 'leeg' : `${laatje.bestanden}/${LAATJE_VOL}`;
    const standStijl = `text-anchor="end" fill="${vol ? '#c22f10' : '#5d6782'}" font-weight="${vol ? 700 : 500}"`;
    const front = `
      <rect x="6" y="6" width="${laatjeBreed - 12}" height="${OPENING}" fill="#5a3d25"/>${binnen}
      <rect x="4" y="${OPENING}" width="${laatjeBreed - 8}" height="${laatjeHoog - OPENING - 6}" rx="8" fill="#f8efe2" stroke="#c7a67e" stroke-width="3"/>
      ${tekst(laatje.naam, 22, OPENING + 48, 33, 'font-weight="700"')}
      ${tekst(stand, laatjeBreed - 20, OPENING + 47, 25, standStijl)}`;
    return { front: `<g transform="${plek}">${front}</g>`, eruit: `<g transform="${plek}">${eruit}</g>` };
  });
  return `
    <rect x="${x + 24}" y="${y + hoog - 6}" width="30" height="40" fill="#7a5433"/>
    <rect x="${x + breed - 54}" y="${y + hoog - 6}" width="30" height="40" fill="#7a5433"/>
    <rect x="${x}" y="${y}" width="${breed}" height="${hoog}" rx="12" fill="#a97a4c"/>
    ${delen.map(({ front }) => front).join('')}${delen.map(({ eruit }) => eruit).join('')}`;
}

function rommel({ functies, breedteRegels }: Kamer, toeval: Toeval): string {
  if (functies.length === 0 && breedteRegels === 0) return plaats(kat, BREEDTE / 2, 1040, 0, 1.3);
  const proppen = Array.from({ length: breedteRegels }, () =>
    plaats(prop, toeval(40, BREEDTE - 40), toeval(VLOER + 55, ONDERSCHRIFT - 30), toeval(0, 360), toeval(0.8, 1.25)));
  const kolommen = 4;
  const rijen = Math.ceil(functies.length / kolommen);
  const kleren = functies.map(({ naam, regels }, i) => {
    const x = ((i % kolommen) + 0.5) * (BREEDTE / kolommen) + toeval(-14, 14);
    const y = VLOER + 85 + ((Math.floor(i / kolommen) + 0.3) * (ONDERSCHRIFT - VLOER - 90)) / rijen + toeval(-16, 16);
    const stuk = KLEREN[i % KLEREN.length]!(STOFFEN[i % STOFFEN.length]!);
    const breed = naam.length * 14 + 28;
    return `${plaats(stuk, x, y, toeval(-55, 55), Math.min(1.7, 0.85 + regels / 200))}
      <rect x="${x - breed / 2}" y="${y + 44}" width="${breed}" height="38" rx="8" fill="#ffffff"/>
      ${tekst(naam, x, y + 71, 24, 'text-anchor="middle" font-weight="600"')}`;
  });
  return proppen.join('') + kleren.join('');
}

function onderschrift({ laatjes, functies, breedteRegels }: Kamer): string {
  const vol = laatjes.filter(({ bestanden }) => bestanden > LAATJE_VOL).length;
  const regels = [
    [plaats(KLEREN[0]!(STOFFEN[0]!), 70, 1290, 0, 0.4), `${functies.length} kledingstukken: functies van meer dan ${MAX_FUNCTIE} regels`],
    [plaats(prop, 70, 1346, 0, 1.1), `${breedteRegels} proppen: regels van meer dan ${MAX_BREEDTE} tekens`],
    ['<rect x="46" y="1386" width="48" height="32" rx="6" fill="#a97a4c"/><rect x="62" y="1399" width="16" height="6" rx="3" fill="#f8efe2"/>',
      `${vol} ${vol === 1 ? 'laatje' : 'laatjes'} te vol: meer dan ${LAATJE_VOL} bestanden op één hoop`],
  ];
  return `<rect y="${ONDERSCHRIFT}" width="${BREEDTE}" height="${HOOGTE - ONDERSCHRIFT}" fill="#ffffff"/>
    ${regels.map(([icoon, zin], i) => icoon + tekst(zin!, 116, 1300 + i * 56, 30)).join('')}`;
}

function oordeel({ laatjes, functies, breedteRegels }: Kamer): string {
  const punten = functies.length * 3 + breedteRegels + laatjes.filter(({ bestanden }) => bestanden > LAATJE_VOL).length * 6;
  if (punten === 0) return 'Helemaal opgeruimd';
  return punten < 20 ? 'Bijna netjes' : 'Flink rommelig';
}

export function tekenKamer(kamer: Kamer): string {
  const toeval = maakToeval(42);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BREEDTE} ${HOOGTE}" width="${BREEDTE}" height="${HOOGTE}"
    font-family="Inter, system-ui, sans-serif" fill="#0b1b4d">
    ${achtergrond()}
    ${tekst('De kamer van OVisual', 50, 92, 52, 'font-weight="700"')}
    ${tekst(oordeel(kamer), 50, 146, 36)}
    ${plaats(plant, 690, 196)}${plaats(raam, 910, 108)}
    ${kast(kamer.laatjes, toeval)}${rommel(kamer, toeval)}${onderschrift(kamer)}
  </svg>`;
}
