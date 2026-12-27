import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pakUit, type IngepakteGrond } from '../../src/lib/wegen/inpakken.ts';
import { pakPunten, type Wegennet } from '../../src/lib/wegen/wegennet.ts';
import { haalWegvakken } from './haalWegvakken.ts';
import { maakStroken, type Plek } from './stroken.ts';
import { maakVlakzoeker } from './vlakken.ts';

/**
 * Maakt de rijstroken voor het verkeer rond een station: `node scripts/wegennet/index.ts DT`.
 * De richting komt uit het Nationaal Wegenbestand, de breedte van de weg uit de kaart die al in de app zit.
 */
const OMGEVING = '../../src/services/omgeving';
const code = (process.argv[2] ?? '').toUpperCase();
const pad = (naam: string) => new URL(`${OMGEVING}/kaarten/${naam}.json`, import.meta.url);
if (!/^[A-Z]{1,7}$/.test(code) || !existsSync(pad(code))) throw new Error('Geef de code van een station met een vaste kaart, zoals DT');
const lees = (naam: string) => JSON.parse(readFileSync(pad(naam), 'utf8')) as
  { grond: IngepakteGrond; plattegrond: { station: { lat: number; lng: number } } };

const { station } = lees(code).plattegrond;
const RIJBAAN = /^(rijbaan|woonerf|inrit|parkeervlak)/;
const wegdelen = [code, `${code}-centrum`].filter((naam) => existsSync(pad(naam))).flatMap((naam) => pakUit(lees(naam).grond).wegdelen);
const METER = 111_320;
const oost = Math.cos((station.lat * Math.PI) / 180) * METER;
const naar = (lat: number, lng: number): Plek => [(lng - station.lng) * oost, (station.lat - lat) * METER];
const rijbaan = wegdelen.filter(({ functie, hoogte }) => hoogte >= 0 && RIJBAAN.test(functie ?? ''));
const alle = rijbaan.flatMap(({ randen }) => randen.flat());
const [lat, lng] = [alle.map(([een]) => een), alle.map(([, een]) => een)];
const uiterste = (rij: readonly number[]) =>
  rij.reduce<[number, number]>(([min, max], een) => [Math.min(min, een), Math.max(max, een)], [Infinity, -Infinity]);
const [[zuid, noord], [west, oostrand]] = [uiterste(lat), uiterste(lng)];

const zoeker = (delen: typeof wegdelen) =>
  maakVlakzoeker(delen.map(({ randen }) => randen.map((rand) => rand.map(([a, b]) => naar(a, b)))));
const vlakken = {
  rijbaan: zoeker(rijbaan),
  // Een stoep die over de weg doorloopt of een kruisend fietspad hoort er ook bij.
  over: zoeker(wegdelen.filter(({ hoogte }) => hoogte >= 0)),
};
const wegen = (await haalWegvakken([west, zuid, oostrand, noord])).filter(({ soort }) => soort === 'RB' || soort === 'ERF')
  .map(({ lijn, soort, ...weg }) => ({ ...weg, erf: soort === 'ERF', lijn: lijn.map(([x, y]) => naar(y, x)) }));
const stroken = maakStroken(wegen, vlakken);
const net: Wegennet = {
  bron: 'Wegen: Nationaal Wegenbestand, Rijkswaterstaat via PDOK, CC0. Breedte: BGT, Kadaster via PDOK, CC BY 4.0.',
  opgehaald: new Date().toISOString().slice(0, 10),
  stroken: stroken.map(({ punten, verder, erf }) => ({ punten: pakPunten(punten), verder, ...(erf && { erf: 1 as const }) })),
};
writeFileSync(new URL(`${OMGEVING}/wegennet/${code}.json`, import.meta.url), `${JSON.stringify(net)}\n`);
console.log(`${code}: ${wegen.length} wegvakken, ${stroken.length} rijstroken, ${Math.round(JSON.stringify(net).length / 1000)} kB`);
