# Voice track for POV episodes: Piper TTS per line, per-character pitch/tone, fitted to the line's slot.
# usage: python3 tools/pov_voices.py pov/part1_lines.json out/pov/voice.wav pov/part1_timing.json TOTAL
import sys, json, os, numpy as np, wave
from scipy import signal
from piper import PiperVoice, SynthesisConfig
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lines = json.load(open(sys.argv[1])); out = sys.argv[2]; tout = sys.argv[3]; total = float(sys.argv[4]); SR = 44100
V = {k: PiperVoice.load(os.path.join(ROOT, f'tools/piper/{k}.onnx'), config_path=os.path.join(ROOT, f'tools/piper/{k}.onnx.json')) for k in ['en-us-ryan-high', 'en-us-lessac-medium']}
# speaker: model, pitch factor (>1 higher), length scale, gain, radio
CH = {'you': ('en-us-ryan-high', 1.12, 0.92, 1.0, 0), 'maya': ('en-us-lessac-medium', 1.22, 0.86, 1.0, 0), 'agent': ('en-us-ryan-high', 0.86, 0.95, 1.1, 0),
      'attendant': ('en-us-lessac-medium', 1.05, 0.92, 0.95, 0), 'passenger': ('en-us-ryan-high', 0.95, 0.95, 0.8, 0), 'captain': ('en-us-ryan-high', 0.92, 1.0, 1.0, 1)}
def synth(model, text, ls):
    ch = list(V[model].synthesize(text, SynthesisConfig(length_scale=ls, noise_scale=0.75, noise_w_scale=0.8)))
    a = np.concatenate([c.audio_float_array for c in ch]).astype(np.float64); sr = ch[0].sample_rate
    return a, sr
def trim(a, thr=0.01):
    n = int(0.02 * SR); e = np.sqrt(np.convolve(a * a, np.ones(n) / n, 'same')); i = np.where(e > thr)[0]
    return a[max(0, i[0] - 200):i[-1] + 800] if len(i) else a
mix = np.zeros(int(total * SR) + SR); timing = []
for k, (st, who, text) in enumerate(lines):
    nxt = lines[k + 1][0] if k + 1 < len(lines) else total
    slot = nxt - st - 0.15
    model, pf, ls, gain, radio = CH[who]
    for attempt in range(4):
        a, sr = synth(model, text, ls)
        # pitch shift by resampling (speeds up too, like asetrate)
        a = signal.resample_poly(a, SR, int(round(sr * pf))); a = trim(a)
        if len(a) / SR <= slot or attempt == 3: break
        ls *= max(0.7, slot / (len(a) / SR)) * 0.97
    if radio:
        b, c = signal.butter(4, [450, 3200], 'band', fs=SR); a = signal.lfilter(b, c, a); a = np.tanh(a * 3) / 3 * 2.2
    else:
        b, c = signal.butter(2, 120, 'high', fs=SR); a = signal.lfilter(b, c, a)
    a = a / (np.abs(a).max() + 1e-9) * 0.8 * gain
    i = int(st * SR); mix[i:i + len(a)] += a[:len(mix) - i]
    timing.append({'start': st, 'end': round(st + len(a) / SR, 3), 'who': who, 'text': text})
mix = np.clip(mix[:int(total * SR)], -1, 1); d = (mix * 32767 * 0.95).astype(np.int16)
with wave.open(out, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes(d.tobytes())
json.dump(timing, open(tout, 'w'), indent=1)
for x in timing: print(f"{x['start']:5.1f}-{x['end']:5.1f} {x['who']:9s} {x['text']}")
