import { Hono, type Context } from 'hono';
import { compress } from 'hono/compress';
import { VERVOERSOORTEN } from '../src/services/ov/types.ts';
import { plekVanHalte } from './haltes/zoekHaltes.ts';
import { metTijdzone } from './nederlandseTijd.ts';
import { haalRitlijn } from './ns/ritlijn.ts';
import { haalStations } from './ns/stations.ts';
import { haalTreinbeeld } from './ns/treinbeeld.ts';
import { haalTreinOpPerron } from './ns/treinOpPerron.ts';
import { haalTreinposities } from './ns/treinposities.ts';
import { haalTreinstatus } from './ns/treinstatus.ts';
import { haalVertrekken } from './ns/vertrekken.ts';
import { pandkleurenBij } from './osm/pandkleuren.ts';
import { haalVoorzieningen } from './ns/voorzieningen.ts';
import { haalLooproute } from './pdok/looproute.ts';
import { haalPlattegrond } from './pdok/plattegrond.ts';
import { haalBuitenspullen } from './pdok/buitenspullen.ts';
import { haalTerrein, haalWegdelen } from './pdok/wegdelen.ts';
import { haalHaltevertrekken } from './transitous/haltevertrekken.ts';
import { planReis, zoekAlles } from './planReis.ts';
import { ontvangStoring } from './storing/storing.ts';
import { alleenEigenSite, begrens } from './toegang.ts';
import { haalWeer, plekVanStation } from './weer/weer.ts';

export const app = new Hono();

// Vóór de rem: anders denkt de hosting bij drukte dat de server stuk is.
app.get('/api/status', (c) => c.json({ status: 'ok' }));

app.post('/api/storing', begrens(60, 10), ontvangStoring);

app.use('/api/*', alleenEigenSite(), begrens(600, 150));

const STATION = /^[A-Za-z]{1,8}$/;
const BEELD = /^[a-z0-9_]{1,40}$/;
const SPOOR = /^[A-Za-z0-9-]{1,5}$/;
const STOP = /^([A-Za-z]{1,8}):([A-Za-z0-9-]{0,5})$/;
const MAX_STOPS = 60;
const RIT = /^\d{1,7}$/;
const DATUM = /^\d{4}-\d{2}-\d{2}$/;
const TIJD = /^([01]\d|2[0-3]):[0-5]\d$/;

const ongeldig = (c: Context) => c.json({ fout: 'Ongeldige aanvraag' }, 400);

app.onError((fout, c) => {
  console.error(fout.message);
  return c.json({ fout: 'De reisinformatie is nu niet bereikbaar' }, 502);
});

app.get('/api/haltes', async (c) => {
  const zoek = (c.req.query('zoek') ?? '').slice(0, 80);
  return c.json(await zoekAlles(zoek));
});

app.get('/api/reizen', async (c) => {
  const { van = '', naar = '', via = null, datum = '', tijd = '', moment, zonderTrappen, extraOverstaptijd } = c.req.query();
  const plekken = via === null ? [van, naar] : [van, naar, via];
  const gekozen = (c.req.query('vervoer') ?? 'trein').split(',');
  const vervoer = VERVOERSOORTEN.filter((soort) => gekozen.includes(soort));
  const geldigeDatum = DATUM.test(datum) && !Number.isNaN(Date.parse(datum));
  const geldig = plekken.every((id) => STATION.test(id) || plekVanHalte(id)) && vervoer.length > 0;
  if (!geldig || !geldigeDatum || !TIJD.test(tijd)) return ongeldig(c);

  return c.json(
    await planReis({
      van,
      naar,
      via,
      vervoer,
      moment: metTijdzone(datum, tijd),
      aankomst: moment === 'aankomst',
      zonderTrappen: zonderTrappen === 'true',
      extraOverstaptijd: extraOverstaptijd === 'true',
    }),
  );
});

const DAG_MS = 24 * 60 * 60 * 1000;
/** Alleen gisteren tot en met twee maanden vooruit: daarbuiten weet NS niets, en elk ander moment kost een verzoek. */
function geldigMoment(moment: string): boolean {
  const over = Date.parse(moment) - Date.now();
  return over > -2 * DAG_MS && over < 62 * DAG_MS;
}

/** Stationscode in hoofdletters, of null als NS het station niet kent. */
async function bekendStation(code: string): Promise<string | null> {
  if (!STATION.test(code)) return null;
  const groot = code.toUpperCase();
  return (await haalStations()).some((station) => station.code === groot) ? groot : null;
}

app.get('/api/treinstatus', async (c) => {
  const { rit = '', vertrek = '' } = c.req.query();
  if (!RIT.test(rit) || !geldigMoment(vertrek)) return ongeldig(c);
  const station = await bekendStation(c.req.query('station') ?? '');
  if (!station) return ongeldig(c);
  return c.json(await haalTreinstatus(rit, station, vertrek));
});

app.get('/api/trein', async (c) => {
  const { rit = '', moment = '' } = c.req.query();
  if (!RIT.test(rit) || !geldigMoment(moment)) return ongeldig(c);
  const station = await bekendStation(c.req.query('station') ?? '');
  return station ? c.json(await haalTreinOpPerron(rit, station, moment)) : ongeldig(c);
});

app.get('/api/treinbeeld/:naam', async (c) => {
  const naam = c.req.param('naam');
  if (!BEELD.test(naam)) return ongeldig(c);
  const beeld = process.env.TREINBEELDEN === 'nee' ? null : await haalTreinbeeld(naam);
  if (!beeld) return c.json({ fout: 'Onbekend treinbeeld' }, 404);
  return c.body(beeld, 200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800' });
});

app.get('/api/vertrekken', async (c) => {
  const station = await bekendStation(c.req.query('station') ?? '');
  return station ? c.json(await haalVertrekken(station)) : ongeldig(c);
});

/** Bussen en trams bij een station. Null als de tijden nu niet bekend zijn. */
app.get('/api/haltevertrekken', async (c) => {
  const station = c.req.query('station') ?? '';
  if (!STATION.test(station)) return ongeldig(c);
  return c.json(await haalHaltevertrekken(station.toUpperCase()));
});

app.get('/api/plattegrond', async (c) => {
  const station = c.req.query('station') ?? '';
  if (!STATION.test(station)) return ongeldig(c);
  return c.json(await haalPlattegrond(station.toUpperCase()));
});

const GETAL = /^\d{1,2}\.\d{1,6}$/;

/** Kleuren van gebouwen op een plek in Nederland; komt uit een eigen bestand, dus dit kost de bron niets. */
app.get('/api/pandkleuren', (c) => {
  const { lat = '', lng = '' } = c.req.query();
  if (!GETAL.test(lat) || !GETAL.test(lng)) return ongeldig(c);
  c.header('Cache-Control', 'public, max-age=86400');
  return c.json(pandkleurenBij({ lat: Number(lat), lng: Number(lng) }));
});

for (const [pad, haal] of [['wegdelen', haalWegdelen], ['terrein', haalTerrein], ['buitenspullen', haalBuitenspullen]] as const) {
  app.get(`/api/${pad}`, compress(), async (c) => {
    const station = c.req.query('station') ?? '';
    if (!STATION.test(station)) return ongeldig(c);
    const delen = await haal(station.toUpperCase());
    if (delen === 'onbekend') return c.json({ fout: 'Onbekend station' }, 404);
    if (delen === 'later') return c.json({ fout: 'De kaart van de straat laadt nog' }, 503, { 'Retry-After': '20' });
    return c.json(delen);
  });
}

app.get('/api/voorzieningen', async (c) => {
  const station = c.req.query('station') ?? '';
  if (!STATION.test(station)) return ongeldig(c);
  return c.json(await haalVoorzieningen(station.toUpperCase()));
});

/** Waar een station ligt, zodat de app zelf het weer kan vragen zonder de plek van de reiziger te noemen. */
app.get('/api/plek', async (c) => {
  const station = c.req.query('station') ?? '';
  if (!STATION.test(station)) return ongeldig(c);
  return c.json(await plekVanStation(station.toUpperCase()));
});

app.get('/api/weer', async (c) => {
  const station = c.req.query('station') ?? '';
  if (!STATION.test(station)) return ongeldig(c);
  return c.json(await haalWeer(station.toUpperCase()));
});

app.get('/api/looproute', async (c) => {
  const { station = '', van = '', naar = '', zonderTrappen } = c.req.query();
  if (!STATION.test(station) || !SPOOR.test(van) || !SPOOR.test(naar)) return ongeldig(c);
  return c.json(await haalLooproute(station.toUpperCase(), van, naar, zonderTrappen === 'true'));
});

app.get('/api/ritlijn', async (c) => {
  const stops = (c.req.query('stops') ?? '').split(',').map((stop) => STOP.exec(stop));
  if (stops.length < 2 || stops.length > MAX_STOPS || stops.includes(null)) return ongeldig(c);
  return c.json(await haalRitlijn(stops.map((stop) => `${stop![1]!.toUpperCase()}:${stop![2]}`).join(',')));
});

/** Alleen de treinen uit de reis; de rest gaat de reiziger niet aan. */
app.get('/api/treinposities', async (c) => {
  const ritten = (c.req.query('ritten') ?? '').split(',');
  if (ritten.length > 12 || !ritten.every((rit) => RIT.test(rit))) return ongeldig(c);
  return c.json((await haalTreinposities()).filter(({ ritnummer }) => ritten.includes(ritnummer)));
});
