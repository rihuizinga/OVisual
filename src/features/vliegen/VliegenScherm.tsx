import { useCallback, useMemo, useState } from 'react';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import type { Startplek } from '@/lib/3d/wereld/waar/startplekken';
import type { Wegdoel } from '@/lib/3d/wereld/wegwijs/maakWegwijs';
import { BRON } from '@/lib/bronnen';
import { useOphalen } from '@/lib/useOphalen';
import { zoekkaart } from '@/services/omgeving/zoekkaart';
import { inDeStad, STAD, VASTE_PUNTEN, zoekpunt, type Kaartpunt } from './kaart/punten';
import { Vliegkaart, type Kaarthier } from './kaart/Vliegkaart';
import { Zoeker } from './Zoeker';

interface Props {
  /** Waar je in de wereld staat; null als we dat niet weten. */
  hier?: Kaarthier | null;
  onTerug: () => void;
  /** Begin in de wereld op deze plek. */
  onBegin: (plek: Startplek) => void;
  /** Terug naar waar je stond, met pijlen naar deze plek. */
  onWijs: (doel: Wegdoel) => void;
}

const uitleg = (
  <Uitleg titel={`Kaart van ${STAD.naam}`} bronnen={[BRON.kadaster, BRON.osm, BRON.overture, BRON.dhl, BRON.straatfotos]}>
    <p>Zoek een winkel of adres, of tik op Pakketpunt, Brievenbus of Container. Het dichtstbijzijnde staat bovenaan.</p>
    <p>Kies "Wijs de weg" en volg de blauwe pijlen. Bij een uitje, een station of een bekend gebouw kun je ook meteen beginnen.</p>
    <p>De afstand in de lijst is hemelsbreed. De route volgt de straten; let zelf op stoeprand, paaltjes en verkeer.</p>
    <p>De plekken komen uit open bronnen. Er kan er een ontbreken of net dicht zijn. Van DPD en GLS kennen we er in Delft nog geen.</p>
  </Uitleg>
);

/** De kaart van de stad: waar je bent, en waar je heen wilt. */
export function VliegenScherm({ hier = null, onTerug, onBegin, onWijs }: Props) {
  const [gekozen, setGekozen] = useState<Kaartpunt | null>(null);
  const { data, fout } = useOphalen(useCallback((signal: AbortSignal) => zoekkaart.plekken(STAD.code, signal), []));
  const ik = hier && inDeStad(hier.plek) ? hier : null;
  const punten = useMemo(() => [...VASTE_PUNTEN, ...(data ?? []).map(zoekpunt)], [data]);
  // Winkels en containers staan er niet los op: dan zie je de straten niet meer. Je vindt ze met zoeken.
  const opKaart = useMemo(() => punten.filter((punt) => VASTE_PUNTEN.includes(punt) || punt.soort === 'pakket'), [punten]);

  return (
    <section>
      <Schermkop titel={`Kaart van ${STAD.naam}`} onTerug={onTerug} uitleg={uitleg} />
      <Zoeker punten={punten} vanaf={ik?.plek ?? STAD.midden} onKies={setGekozen} />
      {fout && !data && <p role="status">Winkels en pakketpunten laden lukt nu niet. Zoeken op adres kan wel.</p>}
      <Vliegkaart
        punten={opKaart}
        gekozen={gekozen}
        hier={ik}
        onKies={setGekozen}
        onBegin={({ start }) => start && onBegin(start)}
        onWijs={({ id, naam, plek }) => onWijs({ id, naam, plek })}
      />
    </section>
  );
}
