import { Activity, Suspense } from 'react';
import { Logo } from '@/components/logo';
import { Schermkop } from '@/components/Schermkop';
import styles from './App.module.css';
import { bewaarOpenSchermen, leesOpenReis, leesOpenSchermen, vultScherm } from './openReis';
import { SchermInhoud, type Scherm } from './schermen';
import { Schermvangnet } from './Schermvangnet';
import { Blad, Telefoon } from './Telefoon';
import { Vangnet } from './Vangnet';
import { useSchermen } from './useSchermen';

const OPSLAG = { lees: leesOpenSchermen, bewaar: bewaarOpenSchermen };

/** Onderop ligt altijd de wereld. Daarboven je telefoon met de reisplanner, of één scherm dat alles vult. */
export function App() {
  const { stapel, open, werkBij, terug, terugNaarBegin } = useSchermen<Scherm>(OPSLAG);
  const boven = stapel.length - 1;
  const vol = vultScherm(stapel[boven]!);
  const telefoon = stapel.findIndex(({ soort }) => soort === 'telefoon');
  /** Je reis staat er nog als je je telefoon eerder wegstopte. */
  const pakTelefoon = () => open({ soort: 'telefoon' }, ...leesOpenReis());

  /** Van de kaart de wereld in: naar de wereld die er al lag, maar dan op de nieuwe plek. */
  function beginWereld(maak: (vorige: Scherm) => Scherm) {
    werkBij(0, maak(stapel[0]!));
    terug();
  }

  function toon(i: number) {
    const links = i === 0 ? { onTelefoon: pakTelefoon } : { onTerug: terug };
    return (
      <Schermvangnet key={i} {...links} metReis={stapel.slice(0, i).some(({ soort }) => soort === 'details')}>
        <Suspense fallback={<><Schermkop titel="Even laden" {...links} />{i === 0 && <p className={styles.start}><Logo /></p>}</>}>
          <SchermInhoud
            {...{ open, terug, beginWereld, pakTelefoon }}
            scherm={stapel[i]!}
            opTelefoon={telefoon > 0}
            werkBij={(vers) => werkBij(i, vers)}
          />
        </Suspense>
      </Schermvangnet>
    );
  }

  return (
    <main className={styles.scherm}>
      <Vangnet>
        {/* De wereld neemt honderden MB in. Onder een ander groot scherm gaat hij weg; een briefje onthoudt waar je was. */}
        {!vol && toon(0)}
        {telefoon > 0 && (
          <Activity mode={vol ? 'hidden' : 'visible'}>
            <Telefoon onTerug={terug} onWeg={terugNaarBegin}>
              {/* Activity bewaart de staat van onderliggende schermen, maar stopt hun verversing. */}
              {stapel.map((scherm, i) => (i < telefoon || vultScherm(scherm) ? null : (
                <Activity key={i} mode={i < boven ? 'hidden' : 'visible'}><Blad>{toon(i)}</Blad></Activity>
              )))}
            </Telefoon>
          </Activity>
        )}
        {vol && toon(boven)}
      </Vangnet>
    </main>
  );
}
