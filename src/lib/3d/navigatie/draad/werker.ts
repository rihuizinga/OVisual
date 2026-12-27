import { maakRoutewerk, type Opdracht } from './routewerk';

/** Zo lang werken we door voor we weer kijken of er een vraag is. */
const HAP_MS = 12;
/** Duurt een hap zo kort, dan was er niets te doen. Even later kijken we nog eens, want de wereld moet eerst een poosje stilstaan. */
const [NIETS_MS, NOG_EENS] = [0.5, 8];
const RUST_MS = 60;

const werk = maakRoutewerk((uit) => self.postMessage(uit));
let wekker: ReturnType<typeof setTimeout> | undefined;

function vooruit(nogKeer: number) {
  const begin = performance.now();
  werk.vooruit(HAP_MS);
  const niets = performance.now() - begin < NIETS_MS;
  if (niets && nogKeer === 0) return;
  wekker = setTimeout(vooruit, niets ? RUST_MS : 0, niets ? nogKeer - 1 : NOG_EENS);
}

self.onmessage = ({ data }: MessageEvent<Opdracht>) => {
  clearTimeout(wekker);
  werk.doe(data);
  wekker = setTimeout(vooruit, RUST_MS, NOG_EENS);
};
