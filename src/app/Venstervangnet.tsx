import { Component, type ReactNode } from 'react';
import { vergeetMislukte } from './laadLater';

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

  override componentDidCatch() {
    vergeetMislukte();
    this.props.onMislukt();
  }

  override render() {
    return this.state.stuk ? null : this.props.children;
  }
}
