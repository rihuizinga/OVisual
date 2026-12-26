import { EigenPlekLaag } from '@/components/kaart/EigenPlekLaag';
import { Kaart } from '@/components/kaart/Kaart';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import { BRON } from '@/lib/bronnen';
import type { Etappe } from '@/services/ov/types';
import { kaarttitel } from './reisOpKaart';
import { ReisLaag } from './ReisLaag';

interface Props {
  /** Alle ritten van de reis; andere voertuigen laten we weg. */
  etappes: Etappe[];
  gevolgd: Etappe;
  onTerug: () => void;
}

const UTRECHT = { lat: 52.0889, lng: 5.1103 };

const UITLEG = (
  <Uitleg titel="Deze kaart" bronnen={[BRON.ns, BRON.transitous, BRON.osm, BRON.kadaster]}>
    <p>Je ziet alleen je eigen reis. Stippels zijn lopen. Van bussen, trams en metro's zien we niet waar ze nu rijden.</p>
  </Uitleg>
);

export function LivekaartScherm({ etappes, gevolgd, onTerug }: Props) {
  return (
    <section>
      <Schermkop titel={kaarttitel(gevolgd)} onTerug={onTerug} uitleg={UITLEG} />
      <Kaart midden={gevolgd.vertrek.plek ?? UTRECHT} zoom={12} label="Kaart van je reis">
        <ReisLaag etappes={etappes} gevolgd={gevolgd} />
        <EigenPlekLaag />
      </Kaart>
    </section>
  );
}
