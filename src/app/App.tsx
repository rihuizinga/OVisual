import { Activity, Suspense } from 'react';
import { Logo } from '@/components/logo';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import { ZoekScherm } from '@/features/zoeken';
import styles from './App.module.css';
import { bewaarOpenReis, leesOpenReis } from './openReis';
import { SchermInhoud, type Scherm } from './schermen';
import { Schermvangnet } from './Schermvangnet';
import { Vangnet } from './Vangnet';
import { useSchermen } from './useSchermen';

/** De gids wacht op de Markt; daar kom je meteen neer. */
const STADSWANDELING: Scherm = { soort: 'wereld', station: { id: 'DT', naam: 'Delft' }, begin: { id: 'DT:Markt' } };

const OPSLAG = { lees: () => leesOpenReis(), bewaar: bewaarOpenReis };

/**
 * Deze schermen nemen honderden MB in en beginnen toch opnieuw als je terugkomt. Verborgen bewaren kost dan alleen geheugen,
 * en daar gaat een telefoon van onderuit.
 */
const magWeg = ({ soort }: Scherm) => soort === 'wereld' || soort === 'vliegen';

export function App() {
  const { stapel, open, werkBij, terug } = useSchermen<Scherm>(OPSLAG);

  /** Van de kaart de wereld in. Lag er een wereld onder de kaart, dan ga je daarnaar terug, maar dan op de nieuwe plek. */
  function beginWereld(i: number, maak: (vorige: Scherm | null) => Scherm) {
    const vorige = stapel[i - 1];
    if (vorige?.soort !== 'wereld') return open(maak(null));
    werkBij(i - 1, maak(vorige));
    terug();
  }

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
          <button type="button" className={styles.wereld} onClick={() => open({ soort: 'wereld', station: { id: 'DT', naam: 'Delft' } })}>
            <strong>Stap in de wereld</strong>
            <span>Loop rond op station Delft, in 3D</span>
          </button>
          <button type="button" className={styles.wereld} onClick={() => open(STADSWANDELING)}>
            <strong>Stadswandeling door Delft</strong>
            <span>Met een gids en een groepje, vanaf de Markt</span>
          </button>
          <button type="button" className={styles.wereld} onClick={() => open({ soort: 'vliegen' })}>
            <strong>Kies een plek op de kaart</strong>
            <span>Begin bij een station of een bekend gebouw</span>
          </button>
        </Activity>
        {stapel.map((scherm, i) => (magWeg(scherm) && i < stapel.length - 1 ? null : (
          <Activity key={i} mode={i < stapel.length - 1 ? 'hidden' : 'visible'}>
            <Schermvangnet onTerug={terug} metReis={stapel.slice(0, i).some(({ soort }) => soort === 'details')}>
              <Suspense fallback={<Schermkop titel="Even laden" onTerug={terug} />}>
                <SchermInhoud
                  {...{ scherm, open, terug }}
                  werkBij={(vers) => werkBij(i, vers)}
                  beginWereld={(maak) => beginWereld(i, maak)}
                />
              </Suspense>
            </Schermvangnet>
          </Activity>
        )))}
      </Vangnet>
    </main>
  );
}
