import { doe, type Opstelling, type Voorwerp } from './opstelling';

const GROET_S = 2.2;

/** In- en uitchecken. Het hele station onthoudt of je bent ingecheckt, dus elke paal vraagt het juiste. */
export function maakIncheckpaal({ id, groep, schermen, reis, plek, sta, klink }: Opstelling): Voorwerp {
  let nog = 0;
  const { scherm, zet } = schermen(0.17, 0.1);
  scherm.position.set(0, 1.322, 0.088);
  scherm.rotation.x = (-24 * Math.PI) / 180;
  groep.add(scherm);
  const check = () => {
    reis.ingecheckt = !reis.ingecheckt;
    reis.netUit = !reis.ingecheckt;
    nog = GROET_S;
    klink(reis.ingecheckt ? 'incheck' : 'uitcheck');
    zet(reis.ingecheckt ? 'goedeReis' : 'totZiens');
  };
  const [inchecken, uitchecken] = [doe('in', 'Inchecken', 'pakken', check), doe('uit', 'Uitchecken', 'pakken', check)];
  return {
    bedienbaar: {
      id,
      naam: 'Incheckpaal',
      plek: () => plek([0, 1.3, 0.1]),
      sta: () => sta(0.7),
      bereik: 1.2,
      handelingen: () => (nog > 0 ? [] : [reis.ingecheckt ? uitchecken : inchecken]),
      reden: () => (nog > 0 ? (reis.ingecheckt ? 'Je bent ingecheckt' : 'Je bent uitgecheckt') : null),
    },
    ververs(sec) {
      if (nog <= 0) return;
      nog -= sec;
      if (nog <= 0) zet(null);
    },
  };
}
