import { Activity, Suspense } from 'react';
import { Logo } from '@/components/Logo';
import { Uitleg } from '@/components/Uitleg';
import { ZoekScherm } from '@/features/zoeken';
import styles from './App.module.css';
import { SchermInhoud, type Scherm } from './schermen';
import { Vangnet } from './Vangnet';
import { useSchermen } from './useSchermen';

export function App() {
  const { stapel, open, terug } = useSchermen<Scherm>();

  return (
    <main className={styles.scherm}>
      <Vangnet>
        {/* Activity bewaart de staat van onderliggende schermen, maar stopt hun verversing. */}
        <Activity mode={stapel.length > 0 ? 'hidden' : 'visible'}>
          <header className={styles.kop}>
            <h1><Logo /></h1>
            <Uitleg titel="Zo werkt OVisual">
              <p>Kies waar je heen gaat. Daarna zie je steeds wat je op dat moment nodig hebt: je spoor, je overstap en je trein.</p>
              <p>Je reist met trein, bus, tram en metro. Je laatste reizen bewaren we alleen op dit toestel.</p>
              <p>OVisual is zelfstandig gemaakt en hoort niet bij NS of andere vervoerders en winkels.</p>
            </Uitleg>
          </header>
          <ZoekScherm onZoek={(zoekvraag) => open({ soort: 'advies', zoekvraag })} />
          <button type="button" className={styles.vlieg} onClick={() => open({ soort: 'wereld', station: { id: 'DT', naam: 'Delft' } })}>
            Loop rond op station Delft
          </button>
          <button type="button" className={styles.vlieg} onClick={() => open({ soort: 'vliegen' })}>Vlieg over Nederland in 3D</button>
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
