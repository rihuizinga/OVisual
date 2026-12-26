import { kat, KLEREN, plaats, prop, STOFFEN } from './figuren.ts';
import { meubels, tekenHuiskamer } from './huiskamer.ts';
import { tekenKast } from './kast.ts';
import { BREEDTE, HOOGTE, ONDERSCHRIFT, tekst, VLOER } from './maten.ts';
import { LAATJE_VOL, MAX_BREEDTE, MAX_FUNCTIE, type Kamer } from './meet.ts';
import { maakToeval, type Toeval } from './toeval.ts';

function rommel({ functies, breedteRegels }: Kamer, toeval: Toeval): string {
  if (functies.length === 0 && breedteRegels === 0) return plaats(kat, BREEDTE / 2, 1280, 0, 1.4);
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
    [plaats(KLEREN[0]!(STOFFEN[0]!), 70, 1610, 0, 0.4), `${functies.length} kledingstukken: functies van meer dan ${MAX_FUNCTIE} regels`],
    [plaats(prop, 70, 1666, 0, 1.1), `${breedteRegels} proppen: regels van meer dan ${MAX_BREEDTE} tekens`],
    ['<rect x="46" y="1706" width="48" height="32" rx="6" fill="#a97a4c"/>' +
      '<rect x="62" y="1719" width="16" height="6" rx="3" fill="#f8efe2"/>',
      `${vol} ${vol === 1 ? 'laatje' : 'laatjes'} te vol: meer dan ${LAATJE_VOL} bestanden op één hoop`],
  ];
  return `<rect y="${ONDERSCHRIFT}" width="${BREEDTE}" height="${HOOGTE - ONDERSCHRIFT}" fill="#ffffff"/>
    ${regels.map(([icoon, zin], i) => icoon + tekst(zin!, 116, 1620 + i * 56, 30)).join('')}`;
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
    ${tekenHuiskamer(oordeel(kamer))}${tekenKast(kamer.laatjes, toeval)}
    ${meubels}${rommel(kamer, toeval)}${onderschrift(kamer)}
  </svg>`;
}
