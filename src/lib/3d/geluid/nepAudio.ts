/** Nagemaakte geluidskaart voor tests: speelt niets, maar weigert onzin en telt mee. Niet gebruiken in schermen. */
interface Nepparam {
  value: number;
  setValueAtTime: (waarde: number, tijd: number) => void;
  setTargetAtTime: (waarde: number, tijd: number, traagheid: number) => void;
  cancelScheduledValues: (tijd: number) => void;
}

export interface Nepbron {
  naam: string;
  begin: number;
  eind: number;
}

function keur(...waarden: number[]) {
  if (waarden.some((waarde) => !Number.isFinite(waarde))) throw new TypeError(`Geen getal voor de geluidskaart: ${waarden.join(', ')}`);
}

function maakParam(begin: number): Nepparam {
  let nu = begin;
  return {
    get value() {
      return nu;
    },
    set value(waarde) {
      keur(waarde);
      nu = waarde;
    },
    setValueAtTime(waarde, tijd) {
      keur(waarde, tijd);
      nu = waarde;
    },
    setTargetAtTime(waarde, tijd, traagheid) {
      keur(waarde, tijd, traagheid);
      nu = waarde;
    },
    cancelScheduledValues: keur,
  };
}

const PARAMS = ['gain', 'frequency', 'Q', 'pan', 'playbackRate', 'detune', 'threshold', 'ratio', 'knee', 'attack', 'release', 'delayTime'];

export function maakNepAudio() {
  let nu = 0;
  let staat = 'suspended';
  const bronnen: Nepbron[] = [];

  function knoop(naam: string) {
    const params = Object.fromEntries(PARAMS.map((param) => [param, maakParam(param === 'gain' ? 1 : 0)]));
    const zelf = {
      naam, ...params, uit: new Set<unknown>(),
      connect(doel: unknown) {
        zelf.uit.add(doel);
        return doel;
      },
      disconnect(doel?: unknown) {
        if (doel) zelf.uit.delete(doel);
        else zelf.uit.clear();
      },
    };
    return zelf;
  }

  function bron(naam: string) {
    const speelt: Nepbron = { naam, begin: Infinity, eind: Infinity };
    return Object.assign(knoop(naam), {
      buffer: null, loop: false, onended: null,
      start(tijd = 0) {
        keur(tijd);
        speelt.begin = tijd;
        bronnen.push(speelt);
      },
      stop(tijd = 0) {
        keur(tijd);
        speelt.eind = tijd;
      },
    });
  }

  const ctx = {
    sampleRate: 48_000, destination: knoop('uit'),
    get currentTime() {
      return nu;
    },
    get state() {
      return staat;
    },
    createGain: () => knoop('gain'), createBiquadFilter: () => knoop('filter'), createStereoPanner: () => knoop('kant'),
    createConvolver: () => knoop('galm'), createDelay: () => knoop('later'), createChannelMerger: () => knoop('samen'),
    createDynamicsCompressor: () => knoop('limiet'), createWaveShaper: () => knoop('dak'),
    createOscillator: () => bron('toon'), createBufferSource: () => bron('klank'),
    createBuffer: (_: number, lengte: number, rate: number) => ({ length: lengte, duration: lengte / rate, copyToChannel() {} }),
    decodeAudioData: async () => ({ length: 48_000, duration: 1 }),
    resume: async () => void (staat = 'running'), suspend: async () => void (staat = 'suspended'),
    close: async () => void (staat = 'closed'),
  };
  return {
    ctx: ctx as unknown as AudioContext,
    bronnen,
    /** Laat de tijd van de geluidskaart verstrijken. */
    verder: (sec: number) => void (nu += sec),
  };
}
