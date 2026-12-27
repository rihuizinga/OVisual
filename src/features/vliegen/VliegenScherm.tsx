import { useState } from 'react';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import { BRON } from '@/lib/bronnen';
import type { Startplek } from '@/lib/3d/wereld/waar/startplekken';
import type { Coordinaat } from '@/services/ov/types';
import type { Kaartpunt } from './kaart/punten';
import { Vliegkaart } from './kaart/Vliegkaart';
import { Vlucht } from './Vlucht';
import { Zoeker } from './Zoeker';

interface Props {
  onTerug: () => void;
  /** Begin in de wereld op deze plek. */
  onBegin: (plek: Startplek) => void;
}

/** Kies op de kaart waar je begint: lopend bij een station of gebouw, of vliegend boven een andere plaats. */
export function VliegenScherm({ onTerug, onBegin }: Props) {
  const [gekozen, setGekozen] = useState<Kaartpunt | null>(null);
  const [vlucht, setVlucht] = useState<Coordinaat | null>(null);
  const [hier, setHier] = useState<Coordinaat | null>(null);

  function kies(punt: Kaartpunt | null) {
    setVlucht(null);
    setGekozen(punt);
  }

  function begin({ start, plek }: Kaartpunt) {
    if (start) return onBegin(start);
    setGekozen(null);
    setVlucht(plek);
  }

  const uitleg = (
    <Uitleg titel="Kies waar je begint" bronnen={[BRON.kadaster, BRON.luchtfoto, BRON.osm, BRON.ns]}>
      <p>Tik een plek aan en kies "Begin hier". Je staat er dan meteen. Zoom in of tik op een stad voor meer plekken.</p>
      <p>Bij een blauw rondje kun je lopen. Bij een wit rondje met een vliegertje kun je alleen vliegen.</p>
      <p>Vliegen: veeg omhoog en houd vast. Veeg opzij om te draaien. Liever knoppen? Die zet je rechtsboven aan.</p>
      <p>Gebouwen en luchtfoto zijn echt. Gevels zijn nagemaakt en de grond is vlak, ook in Limburg.</p>
    </Uitleg>
  );

  return (
    <section>
      <Schermkop titel="Kaart van Nederland" onTerug={onTerug} uitleg={uitleg} />
      <Zoeker onKies={kies} />
      {vlucht
        ? <Vlucht begin={vlucht} bijPlek={setHier} onKaart={() => kies(null)} />
        : <Vliegkaart gekozen={gekozen} hier={hier} onKies={kies} onBegin={begin} />}
    </section>
  );
}
