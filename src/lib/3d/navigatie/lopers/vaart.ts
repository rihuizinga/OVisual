import type { Plaats } from '../../wereld/typen';
import type { Loper } from './loper';

/** Tot dit tempo ben je zo de hoek om; pas wie harder gaat, moet afremmen. */
const WANDEL_MPS = 2;
/** Tempo in een lift of poortje, bij het eindpunt en in een scherpe bocht. */
const KRAP_MPS = 1.8;
const REM_MPS2 = 12;
/** Een bocht flauwer dan dit neem je zonder af te remmen; vanaf de scherpe hoek ga je zo rustig als in een poortje. */
const FLAUW = Math.cos(0.15);
const SCHERP = Math.cos(1.2);
/** Verder dan dit ga je nooit in één keer: anders schiet je bij trage beelden een deur of gangpad voorbij. */
const DEELSTAP_M = 0.25;

const ver = (a: Plaats, b: Plaats) => Math.hypot(b.x - a.x, b.z - a.z);

/** Hoe hard je door dit punt van de route kunt: 0 is een scherpe bocht, 1 is rechtdoor. */
function flauwte(van: Plaats, hier: Plaats, naar: Plaats): number {
  const [heen, verder] = [ver(van, hier), ver(hier, naar)];
  if (heen < 0.05 || verder < 0.05) return 1;
  const cos = ((hier.x - van.x) * (naar.x - hier.x) + (hier.z - van.z) * (naar.z - hier.z)) / (heen * verder);
  return Math.max(0, Math.min(1, (cos - SCHERP) / (FLAUW - SCHERP)));
}

/** Het tempo waarmee je de volgende bocht, het eindpunt, de lift of het poortje nog netjes haalt. */
export function veiligTempo({ tempo, plek, route, volgende, terug, lift, poort }: Loper): number {
  if (tempo <= WANDEL_MPS) return tempo;
  if (terug || poort || (lift && lift.fase !== 'heen')) return KRAP_MPS;
  let [uit, van, meters] = [tempo, plek, 0];
  for (let i = volgende; i < route.length && meters < (tempo * tempo) / (2 * REM_MPS2); i++) {
    const [hier, naar] = [route[i]!, route[i + 1]];
    meters += ver(van, hier);
    const halte = lift && i === lift.halte;
    const bocht = KRAP_MPS + (tempo - KRAP_MPS) * (naar && !halte ? flauwte(van, hier, naar) : 0);
    uit = Math.min(uit, Math.sqrt(bocht * bocht + 2 * REM_MPS2 * meters));
    van = hier;
  }
  return uit;
}

/** In hoeveel stukjes een beeld gaat. Wie wandelt loopt gewoon in één keer. */
export const inDelen = ({ tempo }: Loper, sec: number): number =>
  tempo <= WANDEL_MPS ? 1 : Math.max(1, Math.ceil((tempo * sec) / DEELSTAP_M));
