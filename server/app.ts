import { Hono, type Context } from 'hono';
import { metTijdzone } from './nederlandseTijd.ts';
import { planReizen } from './ns/reizen.ts';
import { haalStations, zoekStations } from './ns/stations.ts';
import { haalTreinOpPerron } from './ns/treinOpPerron.ts';
import { haalTreinposities } from './ns/treinposities.ts';
import { haalTreinstatus } from './ns/treinstatus.ts';
import { haalVoertuigen } from './ovapi/voertuigen.ts';
import { haalPlattegrond } from './pdok/plattegrond.ts';

export const app = new Hono();

const STATION = /^[A-Za-z]{1,8}$/;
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
  return c.json(zoekStations(await haalStations(), zoek));
});

app.get('/api/reizen', async (c) => {
  const { van = '', naar = '', via, datum = '', tijd = '', moment, zonderTrappen, extraOverstaptijd } = c.req.query();
  const stations = via === undefined ? [van, naar] : [van, naar, via];
  const geldigeDatum = DATUM.test(datum) && !Number.isNaN(Date.parse(datum));
  if (!stations.every((code) => STATION.test(code)) || !geldigeDatum || !TIJD.test(tijd)) return ongeldig(c);

  return c.json(
    await planReizen({
      van,
      naar,
      via,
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

app.get('/api/plattegrond', async (c) => {
  const station = c.req.query('station') ?? '';
  if (!STATION.test(station)) return ongeldig(c);
  return c.json(await haalPlattegrond(station.toUpperCase()));
});

app.get('/api/voertuigen', async (c) => {
  const { zuid, west, noord, oost } = c.req.query();
  const [z, w, n, o] = [zuid, west, noord, oost].map((grens) => Number.parseFloat(grens ?? '')) as [number, number, number, number];
  if ([z, w, n, o].some(Number.isNaN)) return ongeldig(c);

  // Eén haperende bron mag de andere niet van de kaart halen.
  const bronnen = await Promise.allSettled([haalTreinposities(), haalVoertuigen()]);
  if (bronnen.every(({ status }) => status === 'rejected')) throw new Error('Geen enkele positiebron is bereikbaar');
  const voertuigen = bronnen.flatMap((bron) => (bron.status === 'fulfilled' ? bron.value : []));
  return c.json(voertuigen.filter(({ lat, lng }) => lat >= z && lat <= n && lng >= w && lng <= o));
});
