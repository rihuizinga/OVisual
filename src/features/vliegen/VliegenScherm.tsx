import { useState } from 'react';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import { BRON } from '@/lib/bronnen';
import type { Coordinaat } from '@/services/ov/types';
import { Vliegkaart } from './kaart/Vliegkaart';
import { Plaatszoeker } from './Plaatszoeker';
import { Vlucht } from './Vlucht';

/** Kies een plaats op de kaart en vlieg er vrij rond, overal in Nederland. */
export function VliegenScherm({ onTerug }: { onTerug: () => void }) {
  const [begin, setBegin] = useState<Coordinaat | null>(null);
  const [hier, setHier] = useState<Coordinaat | null>(null);

  const uitleg = (
    <Uitleg titel="Rondvliegen" bronnen={[BRON.kadaster, BRON.luchtfoto, BRON.osm, BRON.cbs]}>
      <p>Tik een plaats aan om erheen te vliegen. Tik op een provincie voor meer plaatsen.</p>
      <p>Veeg omhoog en houd vast om te vliegen. Veeg opzij om te draaien. Liever knoppen? Die zet je rechtsboven aan.</p>
      <p>Gebouwen en luchtfoto zijn echt. Gevels zijn nagemaakt en de grond is vlak, ook in Limburg.</p>
    </Uitleg>
  );

  return (
    <section>
      <Schermkop titel="Boven Nederland" onTerug={onTerug} uitleg={uitleg} />
      {begin
        ? <Vlucht begin={begin} bijPlek={setHier} onKaart={() => setBegin(null)} />
        : <Vliegkaart hier={hier} onKies={setBegin} />}
      <Plaatszoeker onKies={({ plek }) => setBegin(plek)} />
    </section>
  );
}
