import { nederlandseTijd } from '../nederlandseTijd';

const weekdag = (datum: string) => new Date(`${datum}T12:00:00Z`).getUTCDay();

/** Eerste maandag van de maand, rond 12:00 uur in Nederland. */
export function isSirenetest(moment: number): boolean {
  const { datum, tijd } = nederlandseTijd(new Date(moment));
  return weekdag(datum) === 1 && Number(datum.slice(8)) <= 7 && (tijd === '12:00' || tijd === '12:01');
}

/** Dagen waarop reizigers in de 3D-wereld zich verkleden. */
export function feestdag(moment: number): 'kerst' | 'koningsdag' | null {
  const { datum } = nederlandseTijd(new Date(moment));
  const dag = datum.slice(5);
  if (dag >= '12-24' && dag <= '12-26') return 'kerst';
  // Valt 27 april op zondag, dan is het feest een dag eerder.
  const opZondag = weekdag(`${datum.slice(0, 4)}-04-27`) === 0;
  return dag === (opZondag ? '04-26' : '04-27') ? 'koningsdag' : null;
}
