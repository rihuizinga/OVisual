import { Activity, Suspense } from 'react';
import { ZoekScherm } from '@/features/zoeken';
import styles from './App.module.css';
import { SchermInhoud, type Scherm } from './schermen';
import { Vangnet } from './Vangnet';
import { useSchermen } from './useSchermen';

export function App() {
  const { stapel, open, terug } = useSchermen<Scherm>();

  return (
    <main className={styles.scherm}>
      <h1>OVisual</h1>
      <Vangnet>
        {/* Activity bewaart de staat van onderliggende schermen, maar stopt hun verversing. */}
        <Activity mode={stapel.length > 0 ? 'hidden' : 'visible'}>
          <ZoekScherm onZoek={(zoekvraag) => open({ soort: 'advies', zoekvraag })} />
        </Activity>
        <Suspense fallback={<p role="status">Laden…</p>}>
          {stapel.map((scherm, i) => (
            <Activity key={i} mode={i < stapel.length - 1 ? 'hidden' : 'visible'}>
              <SchermInhoud scherm={scherm} open={open} terug={terug} />
            </Activity>
          ))}
        </Suspense>
      </Vangnet>
    </main>
  );
}
