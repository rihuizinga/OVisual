import { Hono, type Context } from 'hono';
import { VERVOERSOORTEN } from '../src/services/ov/types.ts';
import { plekVanHalte } from './haltes/zoekHaltes.ts';
import { metTijdzone } from './nederlandseTijd.ts';
import { haalRitlijn } from './ns/ritlijn.ts';
import { haalTreinbeeld } from './ns/treinbeeld.ts';
import { haalTreinOpPerron } from './ns/treinOpPerron.ts';
import { haalTreinposities } from './ns/treinposities.ts';
import { haalTreinstatus } from './ns/treinstatus.ts';
import { haalVertrekken } from './ns/vertrekken.ts';
import { pandkleurenBij } from './osm/pandkleuren.ts';
import { haalLooproute } from './pdok/looproute.ts';
import { haalPlattegrond } from './pdok/plattegrond.ts';
import { planReis, zoekAlles } from './planReis.ts';
import { alleenEigenSite, begrens } from './toegang.ts';
import { haalWeer } from './weer/weer.ts';

export const app = new Hono();

app.use('/api/*', alleenEigenSite(), begrens(600));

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

app.get('/api/status', (c) => c.json({ status: 'ok' }));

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

const geldigMoment = (moment: string) => !Number.isNaN(Date.parse(moment));

app.get('/api/treinstatus', async (c) => {
  const { rit = '', station = '', vertrek = '' } = c.req.query();
  if (!RIT.test(rit) || !STATION.test(station) || !geldigMoment(vertrek)) return ongeldig(c);
  return c.json(await haalTreinstatus(rit, station, vertrek));
});

app.get('/api/trein', async (c) => {
  const { rit = '', station = '', moment = '' } = c.req.query();
  if (!RIT.test(rit) || !STATION.test(station) || !geldigMoment(moment)) return ongeldig(c);
  return c.json(await haalTreinOpPerron(rit, station, new Date(moment).toISOString()));
});

app.get('/api/treinbeeld/:naam', async (c) => {
  const naam = c.req.param('naam');
  if (!BEELD.test(naam)) return ongeldig(c);
  const beeld = process.env.TREINBEELDEN === 'nee' ? null : await haalTreinbeeld(naam);
  if (!beeld) return c.json({ fout: 'Onbekend treinbeeld' }, 404);
  return c.body(beeld, 200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800' });
});

app.get('/api/vertrekken', async (c) => {
  const station = c.req.query('station') ?? '';
  if (!STATION.test(station)) return ongeldig(c);
  return c.json(await haalVertrekken(station.toUpperCase()));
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
