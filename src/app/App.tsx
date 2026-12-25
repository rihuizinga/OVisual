import { ReisadviesScherm } from '@/features/reisadvies';
import { ZoekScherm } from '@/features/zoeken';
import type { Zoekvraag } from '@/services/ov/types';
import styles from './App.module.css';
import { useSchermen } from './useSchermen';

type Scherm = { soort: 'advies'; zoekvraag: Zoekvraag };

export function App() {
  const { stapel, open, terug } = useSchermen<Scherm>();
  const bovenste = stapel.at(-1);

  return (
    <main className={styles.scherm}>
      <h1>OVisual</h1>
      {/* Onderliggende schermen blijven bestaan, zodat hun invoer bewaard blijft. */}
      <div hidden={bovenste !== undefined}>
        <ZoekScherm onZoek={(zoekvraag) => open({ soort: 'advies', zoekvraag })} />
      </div>
      {bovenste?.soort === 'advies' && (
        <ReisadviesScherm zoekvraag={bovenste.zoekvraag} onTerug={terug} onKies={() => {}} />
      )}
    </main>
  );
}
