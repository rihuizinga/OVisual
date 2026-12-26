"""Spreekt opdrachten in. Invoer: JSON-lijst van {model, tekst, toon, hoofd, tempo, naar}. Uitvoer: opus-bestanden, een regel per zin."""
import json
import os
import subprocess
import sys

os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np
import onnxruntime
import soundfile
from piper_tts import PiperVoice, SynthesisConfig

_maak = onnxruntime.InferenceSession


def _zuinig(*args, **kw):
    """Een rekenkern, zodat de rest van de computer door kan."""
    keuzes = kw.get('sess_options') or onnxruntime.SessionOptions()
    keuzes.intra_op_num_threads = keuzes.inter_op_num_threads = 1
    kw['sess_options'] = keuzes
    return _maak(*args, **kw)


onnxruntime.InferenceSession = _zuinig
RATE = 22050
NIVEAU = 10 ** (-20 / 20)
map_modellen, opdrachten = sys.argv[1], json.load(open(sys.argv[2]))
stemmen = {}


def zonder_stilte(golf):
    luid = np.flatnonzero(np.abs(golf) > 0.012)
    if not len(luid):
        return golf
    return golf[max(0, luid[0] - int(0.03 * RATE)):luid[-1] + int(0.12 * RATE)]


def andere_toon(golf, keer, tijdelijk):
    if abs(keer - 1) < 0.01:
        return golf
    soundfile.write(tijdelijk, golf, RATE)
    uit = tijdelijk + '.uit.wav'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tijdelijk, '-af',
                    f'rubberband=pitch={keer}:formant=preserved:pitchq=quality', uit], check=True)
    golf = soundfile.read(uit, dtype='float32')[0]
    os.remove(tijdelijk)
    os.remove(uit)
    return golf


for werk in opdrachten:
    naam = werk['model']
    if naam not in stemmen:
        stemmen[naam] = PiperVoice.load(f'{map_modellen}/{naam}/{naam}-medium.onnx')
    hoofd, tempo = werk['hoofd'], werk['tempo']
    delen = stemmen[naam].synthesize(werk['tekst'], SynthesisConfig(length_scale=hoofd / tempo))
    golf = np.concatenate([deel.audio_float_array for deel in delen]).astype(np.float32)
    # Sneller afspelen maakt het hoofd kleiner; `length_scale` haalt het tempo weer terug. Daarna alleen nog de toonhoogte.
    golf = np.interp(np.arange(0, len(golf) - 1, hoofd), np.arange(len(golf)), golf).astype(np.float32)
    golf = zonder_stilte(andere_toon(golf, werk['toon'] / hoofd, werk['naar'] + '.toon.wav'))
    luid = np.sqrt(np.mean(golf[np.abs(golf) > 0.02] ** 2)) if (np.abs(golf) > 0.02).any() else 1
    golf = golf * min(NIVEAU / luid, 0.9 / max(1e-6, np.abs(golf).max()))
    tijdelijk = werk['naar'] + '.wav'
    soundfile.write(tijdelijk, golf, RATE)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tijdelijk, '-map_metadata', '-1', '-c:a', 'libopus', '-b:a', '20k',
                    '-ac', '1', '-application', 'voip', '-f', 'ogg', werk['naar']], check=True)
    os.remove(tijdelijk)
    print(json.dumps({'naar': werk['naar'], 'duur': len(golf) / RATE}), flush=True)
