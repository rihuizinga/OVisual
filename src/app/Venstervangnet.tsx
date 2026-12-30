import { Component, type ReactNode } from 'react';
import { meldStoring } from '@/services/storing';
import { LaadFout, vergeetMislukte } from './laadLater';
import { herlaadBijNieuweVersie } from './nieuweVersie';

interface Props {
  onMislukt: () => void;
  children: ReactNode;
}

/** Vangt fouten van een venster op, zodat het scherm eronder blijft staan. Dat scherm vertelt zelf wat er mis is. */
export class Venstervangnet extends Component<Props, { stuk: boolean }> {
  override state = { stuk: false };

  static getDerivedStateFromError() {
    return { stuk: true };
  }

  override componentDidCatch(fout: unknown) {
    vergeetMislukte();
    // Staat er een nieuwe versie online, dan bestaat dit venster hier niet meer en helpt alleen herladen.
    if (fout instanceof LaadFout) void herlaadBijNieuweVersie();
    else meldStoring({ soort: 'fout', fout });
    this.props.onMislukt();
  }

  override render() {
    return this.state.stuk ? null : this.props.children;
  }
}
