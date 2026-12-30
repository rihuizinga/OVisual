import { Component, type ReactNode } from 'react';
import { Pauze } from '@/components/Pauze';
import { Schermkop, type Linksboven } from '@/components/Schermkop';
import { meldStoring } from '@/services/storing';
import { LaadFout, vergeetMislukte } from './laadLater';
import { herlaadBijNieuweVersie } from './nieuweVersie';

type Props = Linksboven & {
  /** Onder dit scherm ligt nog een reis. */
  metReis: boolean;
  children: ReactNode;
};

const WACHT_MS = 10_000;
const MAX_VANZELF = 3;

function omschrijf(fout: unknown) {
  if (!(fout instanceof LaadFout)) return { titel: 'Dit lukt nu niet', uitleg: 'Er ging iets mis in dit scherm.' };
  const titel = navigator.onLine ? 'Even geen verbinding' : 'Geen internet';
  return { titel, uitleg: 'Dit scherm heeft internet nodig. Zodra dat er weer is, gaan we vanzelf verder.' };
}

/** Vangt fouten van één scherm op. De rest van de app, en dus je reis, blijft gewoon staan. */
export class Schermvangnet extends Component<Props, { fout: unknown }> {
  override state: { fout: unknown } = { fout: null };
  private klok: ReturnType<typeof setInterval> | undefined;
  private vanzelf = 0;

  static getDerivedStateFromError(fout: unknown) {
    return { fout };
  }

  override componentDidCatch(fout: unknown) {
    vergeetMislukte();
    if (!(fout instanceof LaadFout)) return meldStoring({ soort: 'fout', fout });
    void herlaadBijNieuweVersie();
    this.wacht();
  }

  override componentWillUnmount() {
    this.stopWachten();
  }

  wacht() {
    this.stopWachten();
    addEventListener('online', this.verder);
    if (this.vanzelf >= MAX_VANZELF) return;
    this.klok = setInterval(() => void herlaadBijNieuweVersie().then((uitkomst) => {
      if (uitkomst === 'zelfde versie' && this.klok) this.verder();
    }), WACHT_MS);
  }

  stopWachten() {
    clearInterval(this.klok);
    this.klok = undefined;
    removeEventListener('online', this.verder);
  }

  verder = () => {
    this.vanzelf += 1;
    this.stopWachten();
    this.setState({ fout: null });
  };

  opnieuw = () => {
    this.stopWachten();
    this.setState({ fout: null });
  };

  override render() {
    const { fout } = this.state;
    const { onTerug, onTelefoon, metReis, children } = this.props;
    if (!fout) return children;
    const terug = onTelefoon
      ? { label: 'Pak je telefoon', onKlik: onTelefoon }
      : { label: metReis ? 'Terug naar je reis' : 'Terug', onKlik: onTerug };
    const { titel, uitleg } = omschrijf(fout);
    return (
      <section>
        <Schermkop titel={titel} {...(onTelefoon ? { onTelefoon } : { onTerug })} />
        <Pauze uitleg={uitleg} terug={terug} onOpnieuw={this.opnieuw} />
      </section>
    );
  }
}
