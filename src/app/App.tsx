import { useState } from 'react';
import { ZoekScherm } from '@/features/zoeken';
import type { Zoekvraag } from '@/services/ov/types';
import styles from './App.module.css';

export function App() {
  const [zoekvraag, setZoekvraag] = useState<Zoekvraag | null>(null);

  return (
    <main className={styles.scherm}>
      <h1>OVisual</h1>
      <ZoekScherm onZoek={setZoekvraag} />
      {/* Tijdelijk, tot de feature reisadvies er is. */}
      <p role="status">
        {zoekvraag &&
          `${zoekvraag.van.naam}${zoekvraag.via ? ` via ${zoekvraag.via.naam}` : ''} naar ${zoekvraag.naar.naam}, ${zoekvraag.moment} ${zoekvraag.tijd}. Reisadviezen komen in een volgende stap.`}
      </p>
    </main>
  );
}
