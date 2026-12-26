import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { omgevingService } from '@/services/omgeving/omgevingService';
import { maakAankleder } from './aankleden';
import { pakIn } from './pakIn';
import { maakPloeg } from './rekenaar/ploeg';
import { verwerkVeilig } from './rekenaar/verwerkVeilig';

const DELFT = { lat: 52.0067, lng: 4.3564 };
const LEIDEN = { lat: 52.1663, lng: 4.4817 };

function maakTegel(): { scene: THREE.Group; deel: THREE.Mesh } {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.BufferAttribute(Float32Array.from([0, 0, 0, 4, 0, 0, 4, 3, 0]), 3));
  vorm.setAttribute('_feature_id_0', new THREE.BufferAttribute(new Float32Array(3), 1));
  vorm.setIndex([0, 1, 2]);
  const deel = new THREE.Mesh(vorm);
  return { deel, scene: new THREE.Group().add(deel) };
}

function maakNeprekenaar() {
  return {
    verwerk: vi.fn(async (tegel) => pakIn(verwerkVeilig(tegel, { kenmerken: {}, kaart: [], foto: null }))),
    zetFoto: vi.fn(async () => undefined), zetBuurt: vi.fn(), stop: vi.fn(),
  };
}

const kleed = (rekenaar = maakNeprekenaar(), bijNieuweVorm = vi.fn()) => ({
  rekenaar, bijNieuweVorm,
  aankleder: maakAankleder({ wereldNaarStation: () => new THREE.Matrix4(), zetNeer: vi.fn(), bijNieuweVorm, ploeg: maakPloeg([rekenaar]) }),
});

const fotoKomt = (foto: THREE.Texture) => {
  foto.image = { complete: true, width: 10 } as HTMLImageElement;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(omgevingService, 'pandkleuren').mockResolvedValue([]);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('gebouwen aankleden', () => {
  test('een gebouw wacht niet op de luchtfoto en krijgt zijn kleur zodra die er is', async () => {
    const { aankleder, bijNieuweVorm, rekenaar } = kleed();
    const [{ scene, deel }, foto] = [maakTegel(), new THREE.Texture()];
    aankleder.zetPlek(DELFT, foto, 840);
    await aankleder.plugin.processTileModel(scene);
    const vorm = deel.geometry;
    expect(vorm.getAttribute('verf')).toBeDefined();
    await vi.advanceTimersByTimeAsync(500);
    expect(rekenaar.zetFoto).not.toHaveBeenCalled();
    bijNieuweVorm.mockClear();
    fotoKomt(foto);
    await vi.advanceTimersByTimeAsync(100);
    expect(bijNieuweVorm).toHaveBeenCalledExactlyOnceWith(deel);
    expect(deel.geometry).toBe(vorm);
  });

  test('is alles bekend, dan wordt een nieuwe tegel maar één keer uitgerekend', async () => {
    const { aankleder, bijNieuweVorm, rekenaar } = kleed();
    const foto = new THREE.Texture();
    fotoKomt(foto);
    aankleder.zetPlek(DELFT, foto, 840);
    await vi.advanceTimersByTimeAsync(100);
    await aankleder.plugin.processTileModel(maakTegel().scene);
    expect(rekenaar.verwerk).toHaveBeenCalledTimes(1);
    expect(bijNieuweVorm).not.toHaveBeenCalled();
  });

  test('een laat antwoord over de vorige plek telt niet meer', async () => {
    const { aankleder, rekenaar } = kleed();
    let geefLaat: (panden: never[]) => void = () => {};
    vi.mocked(omgevingService.pandkleuren).mockReturnValueOnce(new Promise((klaar) => (geefLaat = klaar)));
    const [oud, nieuw] = [new THREE.Texture(), new THREE.Texture()];
    aankleder.zetPlek(DELFT, oud, 840);
    aankleder.zetPlek(LEIDEN, nieuw, 840);
    await vi.advanceTimersByTimeAsync(100);
    rekenaar.zetBuurt.mockClear();
    geefLaat([]);
    fotoKomt(oud);
    await vi.advanceTimersByTimeAsync(200);
    expect(rekenaar.zetBuurt).not.toHaveBeenCalled();
    expect(rekenaar.zetFoto).not.toHaveBeenCalled();
    fotoKomt(nieuw);
    await vi.advanceTimersByTimeAsync(200);
    expect(rekenaar.zetFoto).toHaveBeenCalledExactlyOnceWith(nieuw, 840);
  });
});
