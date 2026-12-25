import { Hono, type Context } from 'hono';
import { metTijdzone } from './nederlandseTijd.ts';
import { planReizen } from './ns/reizen.ts';
import { haalStations, zoekStations } from './ns/stations.ts';

export const app = new Hono();

const STATION = /^[A-Za-z]{1,8}$/;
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
