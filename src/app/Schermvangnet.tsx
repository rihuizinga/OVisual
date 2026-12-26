import { Component, type ReactNode } from 'react';
import { Melding } from '@/components/Melding';
import { Schermkop } from '@/components/Schermkop';
import { LaadFout, vergeetMislukte } from './laadLater';

interface Props {
  onTerug: () => void;
  /** Onder dit scherm ligt nog een reis. */
  metReis: boolean;
  children: ReactNode;
}

interface Staat {
  fout: unknown;
  pogingen: number;
}

const isOffline = () => !navigator.onLine;

/** Staat er een nieuwe versie online, dan bestaan de oude bestanden niet meer. Alleen herladen helpt dan. */
async function herlaadAlsHetKan() {
  const pagina = await fetch(location.href, { cache: 'no-store' }).catch(() => null);
  if (pagina?.ok) location.reload();
}

/** Vangt fouten van één scherm op. De rest van de app, en dus je reis, blijft gewoon staan. */
export class Schermvangnet extends Component<Props, Staat> {
  override state: Staat = { fout: null, pogingen: 0 };

  static getDerivedStateFromError(fout: unknown) {
    return { fout };
  }

  override componentDidMount() {
    addEventListener('online', this.bijVerbinding);
  }

  override componentDidCatch(fout: unknown) {
    vergeetMislukte();
    if (fout instanceof LaadFout && this.state.pogingen > 0) void herlaadAlsHetKan();
  }

  override componentWillUnmount() {
    removeEventListener('online', this.bijVerbinding);
  }

  bijVerbinding = () => {
    if (this.state.fout instanceof LaadFout) this.opnieuw();
  };

  opnieuw = () => this.setState(({ pogingen }) => ({ fout: null, pogingen: pogingen + 1 }));

  override render() {
    const { fout } = this.state;
    if (!fout) return this.props.children;
    const laden = fout instanceof LaadFout;
    const offline = laden && isOffline();
    const reden = laden ? 'Dit scherm laden lukt nu niet.' : 'Er ging iets mis in dit scherm.';
    return (
      <section>
        <Schermkop titel={offline ? 'Geen internet' : 'Dit lukt nu niet'} onTerug={this.props.onTerug} />
        <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: this.opnieuw }}>
          {offline ? 'Je hebt nu geen internet.' : reden}{this.props.metReis && ' Je reis is er nog: ga terug om hem te zien.'}
        </Melding>
      </section>
    );
  }
}
