import type { Toneel } from '@/lib/3d/omgeving/toneel';
import { maakOnderweg, type Onderweg } from '@/lib/3d/trein/meerijden/onderweg';
import type { Volgende } from '@/lib/3d/trein/meerijden/meereis';
import type { Overdracht, Treinopzet } from '@/lib/3d/trein/halte/sporen';
import { maakAarde, type Aarde } from '@/lib/3d/wereld/aarde/aarde';
import { ovService } from '@/services/ov/ovService';
import { maakHalte, type Halte } from './halte';
import { maakReiziger, stapIn, stapUit, type Reiziger } from './reiziger';

const LAMPEN = 0.4;
const TIJDEN_MS = 30_000;

/** Bouwt het volgende station alvast, één keer; lukt dat niet, dan blijft de trein wachten. */
function maakVooruit(bouw: (code: string) => Promise<Halte>) {
  let [klaar, gevraagd]: [Halte | null, string] = [null, ''];
  return {
    halte: () => klaar,
    vraag({ code, spoor }: Volgende): boolean {
      if (gevraagd !== code) {
        [gevraagd, klaar] = [code, null];
        bouw(code).then((halte) => (klaar = halte), (fout: Error) => console.info(`Mee kan niet: ${fout.message}`));
      }
      return klaar?.code === code && klaar.treinen.kent(spoor);
    },
    neem(): Halte {
      const halte = klaar!;
      [klaar, gevraagd] = [null, ''];
      return halte;
    },
  };
}

/** De reiziger op een station: bij het begin stapt hij in de trein van zijn spoor, op het volgende station stapt hij uit. */
function maakBezoek(toneel: Toneel, eigenSpoor: string) {
  let volgendTijden = 0;
  return (halte: Halte, ik: Reiziger, sec: number, nu: number, begin: boolean) => {
    const mee = halte.treinen.ververs(sec, nu, ik.houding(), { oog: toneel.camera.position, mensen: [] });
    for (const { wie, plaats, draai } of mee) if (wie === null) ik.zetNeer(plaats, draai);
    const eigen = begin ? halte.treinen.treinen().find(({ spoor }) => spoor === eigenSpoor) : halte.treinen.mijn();
    if (eigen) (begin ? stapIn : stapUit)(ik, eigen);
    halte.station.ververs(sec, ik.houding());
    if (nu < volgendTijden) return;
    volgendTijden = nu + TIJDEN_MS;
    void halte.verversTijden().catch(() => {});
  };
}

/** Houdt bij in welk station of op welke rit de reiziger is, en wisselt daartussen. */
export function maakReis(toneel: Toneel, eigenSpoor: string) {
  let halte: Halte | null = null;
  let onderweg: Onderweg | null = null;
  let ik: Reiziger | null = null;
  let aarde: Aarde | null = null;
  let [nu, vertrokken] = [0, false];
  const loop: Treinopzet['loop'] = (doel) => void ik?.loopNaar(doel, null);
  const bouw = (code: string) => maakHalte(code, { magMee: (naar) => vooruit.vraag(naar), bijMeerijden: begin, loop, toneel });
  const vooruit = maakVooruit(bouw);
  const bezoek = maakBezoek(toneel, eigenSpoor);

  function begin(overdracht: Overdracht) {
    const { station, treinen, navigatie, ondergronds } = halte!;
    vertrokken = true;
    toneel.scene.remove(station.groep, treinen.groep);
    ik = ik!.verhuis(navigatie, overdracht.ik, 0);
    onderweg = maakOnderweg({
      overdracht, toneel, navigatie, basis: station.basis, bijOmroep: ({ tekst }) => console.info('omroep', tekst),
      ondergronds: { van: ondergronds, naar: vooruit.halte()?.ondergronds },
    });
    onderweg.zetLampen(LAMPEN);
    toneel.scene.add(onderweg.groep);
  }

  function komAan() {
    const nieuw = vooruit.neem();
    const waar = nieuw.treinen.ontvang(onderweg!.stop(), nu);
    if (!waar) throw new Error('Het spoor van aankomst staat niet op de kaart');
    toneel.scene.remove(onderweg!.groep);
    halte?.treinen.opruimen();
    toneel.scene.add(nieuw.station.groep, nieuw.treinen.groep);
    ik = ik!.verhuis(nieuw.navigatie, waar.plaats, waar.draai);
    [halte, onderweg] = [nieuw, null];
    if (!nieuw.ondergronds) {
      aarde = maakAarde(toneel, { midden: nieuw.midden, gaten: nieuw.station.gaten, vervangt: nieuw.station.vervangt }, () => {});
      aarde.zetLampen(LAMPEN);
    }
  }

  return {
    async start(code: string, over: number) {
      halte = await bouw(code);
      const vertrekken = await ovService.vertrekken(code);
      nu = Date.parse(vertrekken.find(({ spoor, vervalt }) => spoor === eigenSpoor && !vervalt)!.verwacht) - over * 1000;
      const wacht = halte.station.plekken.find(({ soort, sporen }) => soort === 'wachtplek' && sporen.includes(eigenSpoor))!;
      ik = maakReiziger(halte.navigatie, wacht);
      toneel.scene.add(halte.station.groep, halte.treinen.groep);
    },
    stap(sec: number) {
      nu += sec * 1000;
      if (!ik || !halte) return;
      if (onderweg?.ververs(sec, nu, ik.houding(), vooruit.halte() !== null)) komAan();
      if (!onderweg) bezoek(halte, ik, sec, nu, !vertrokken);
      ik.stap(sec);
      aarde?.ververs(ik.houding(), toneel.camera.position);
    },
    nu: () => nu,
    ik: () => ik!,
    halte: () => halte,
    onderweg: () => onderweg,
    straks: vooruit.halte,
  };
}
