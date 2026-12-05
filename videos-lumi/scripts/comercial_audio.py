"""Banda sonora del comercial ADVANCE (20 s), sintetizada desde cero.

Las marcas de tiempo coinciden con los cortes del video (30 fps):
  0.60 s  grieta            1.33 s  la grieta se abre
  3.00 s  subida al portal  4.33 s  entrada al portal (golpe + caída)
  7.00 s  arranca la batería (secuencia vertiginosa, cortes cada 34 cuadros)
 13.00 s  corte, subida     14.50 s  se forma el logo (golpe grande)
 13–17 s  música baja para la voz en off
 17.00 s  cierre (golpe + campanas), cola hasta 20 s
Uso: python3 scripts/comercial_audio.py
"""
import wave
from pathlib import Path

import numpy as np

SR = 44100
DUR = 20.0
N = int(DUR * SR)
OUT = Path(__file__).resolve().parent.parent / "public" / "comercial"
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(11)


def t_(d):
    return np.arange(int(d * SR)) / SR


def midi(n):
    return 440 * 2 ** ((n - 69) / 12)


def lowpass(x, cutoff):
    cutoff = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = 1 - np.exp(-2 * np.pi * np.minimum(cutoff, SR / 2.2) / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def highpass(x, cutoff):
    return x - lowpass(x, cutoff)


def env(n, a=0.005, d=0.3):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def saw(f, t):
    return 2 * ((f * t) % 1) - 1


def fftconv(x, h):
    n = len(x) + len(h) - 1
    m = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(h, m), m)[:n]


def reverb_ir(d=2.8, decay=0.7, seed=0, tone=6000):
    r = np.random.default_rng(seed)
    t = t_(d)
    ir = r.standard_normal(len(t)) * np.exp(-t / decay)
    ir = lowpass(ir, tone)
    ir[0] = 0
    return ir / np.sqrt(np.sum(ir ** 2))


IR_L = reverb_ir(seed=1)
IR_R = reverb_ir(seed=2)

# Buses: música (se agacha bajo la voz) y efectos
mus = np.zeros((N, 2))
sfx = np.zeros((N, 2))
wet = np.zeros((N, 2))  # envío a reverb


def place(bus, sig, at, gain=1.0, pan=0.0, send=0.0):
    s = int(at * SR)
    if s >= N:
        return
    sig = np.asarray(sig)[: N - s] * gain
    if sig.ndim == 1:
        l, r = sig * (1 - max(0, pan)), sig * (1 + min(0, pan))
    else:
        l, r = sig[:, 0], sig[:, 1]
    bus[s: s + len(l), 0] += l
    bus[s: s + len(r), 1] += r
    if send:
        wet[s: s + len(l), 0] += l * send
        wet[s: s + len(r), 1] += r * send


# ───────────── diseño sonoro ─────────────

def impact(size=1.0):
    t = t_(2.5)
    f = 120 * np.exp(-t * 6) + 34
    boom = np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * env(len(t), 0.001, 0.55 * size)
    crack = lowpass(rng.standard_normal(len(t)), 5000) * env(len(t), 0.0005, 0.05)
    body = lowpass(rng.standard_normal(len(t)), 900) * env(len(t), 0.002, 0.25 * size)
    return boom * 1.0 + crack * 0.6 + body * 0.7


def braam(root=38, d=3.2):
    t = t_(d)
    x = np.zeros(len(t))
    for n_, g in [(root, 1), (root + 12, 0.6), (root + 7, 0.5), (root + 19, 0.25)]:
        for det in (-0.08, 0.0, 0.09):
            x += saw(midi(n_) * 2 ** (det / 12), t) * g
    cutoff = 150 + 2600 * np.exp(-t / 0.35) * np.minimum(1, t / 0.04)
    x = lowpass(np.tanh(x * 0.6), cutoff)
    return x * env(len(t), 0.03, 1.4)


def electric_crack(d=0.9):
    t = t_(d)
    x = np.zeros(len(t))
    pos = 0.0
    while pos < d - 0.05:
        ln = rng.uniform(0.004, 0.03)
        s = int(pos * SR)
        tt = t_(ln)
        f = rng.uniform(900, 5200)
        z = np.sign(np.sin(2 * np.pi * f * tt + rng.uniform(0, 6))) * rng.uniform(0.3, 1)
        z += rng.standard_normal(len(tt)) * 0.8
        x[s: s + len(tt)] += z[: len(x) - s] * np.exp(-tt / (ln * 0.6))
        pos += ln + rng.exponential(0.025) * (1 + pos * 2)
    return highpass(x, 400) * np.exp(-t / 0.6)


def shimmer(notes, d=3.0, g=1.0):
    t = t_(d)
    x = np.zeros(len(t))
    for i, n_ in enumerate(notes):
        f = midi(n_)
        x += (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.003 * t)) * np.exp(-t / (1.2 + i * 0.2))
    return x * np.minimum(1, t / 0.01) * g


def riser(d, f0=200, f1=4000):
    t = t_(d)
    p = t / d
    noise = rng.standard_normal(len(t))
    sweep = f0 * (f1 / f0) ** p
    x = lowpass(noise, sweep) - lowpass(noise, sweep * 0.4)
    tone = sum(saw(midi(50 + k * 12) * 2 ** (p * 1.0), t) for k in range(3))
    tone = lowpass(tone, 300 + 3500 * p) * 0.25
    return (x + tone) * p ** 2.2


def reverse_swell(d=1.2):
    s = shimmer([62, 69, 74, 77], d, 1.0)[::-1]
    n = rng.standard_normal(len(s))
    n = lowpass(n, 3000)[::-1] * np.exp(-t_(d) / 0.25)[::-1] * 0.4
    return s + n


def whoosh(d=0.5):
    n = int(d * SR)
    noise = rng.standard_normal(n)
    sweep = np.concatenate([np.geomspace(250, 7000, n // 2), np.geomspace(7000, 600, n - n // 2)])
    x = lowpass(noise, sweep) - lowpass(noise, sweep * 0.25)
    return x * np.sin(np.linspace(0, np.pi, n)) ** 2


def blip(f, d=0.06):
    t = t_(d)
    return np.sign(np.sin(2 * np.pi * f * t)) * env(len(t), 0.001, 0.015)


def footstep():
    t = t_(0.18)
    return lowpass(rng.standard_normal(len(t)), 400) * env(len(t), 0.002, 0.03) + \
        np.sin(2 * np.pi * 70 * t) * env(len(t), 0.002, 0.04)


def sub_drop(d=1.6):
    t = t_(d)
    f = 70 * np.exp(-t * 1.6) + 28
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.005, 0.7)


# ───────────── música ─────────────
BPM = 128
BEAT = 60 / BPM


def kick():
    t = t_(0.4)
    return np.tanh(1.6 * np.sin(2 * np.pi * np.cumsum(160 * np.exp(-t * 28) + 45) / SR)) * env(len(t), 0.001, 0.16)


def clap():
    t = t_(0.3)
    return highpass(rng.standard_normal(len(t)), 1100) * env(len(t), 0.001, 0.07)


def hat(open_=False):
    t = t_(0.2 if open_ else 0.05)
    return highpass(rng.standard_normal(len(t)), 7000) * env(len(t), 0.0005, 0.06 if open_ else 0.012)


# progresión en re menor: Dm – Bb – F – C
PROG = [(38, [62, 65, 69]), (34, [62, 65, 70]), (41, [60, 65, 69]), (36, [60, 64, 67])]


def drone(d):
    t = t_(d)
    x = sum(saw(midi(26) * 2 ** (det / 12), t) for det in (-0.1, 0, 0.1)) / 3
    x = lowpass(x, 180 + 60 * np.sin(2 * np.pi * 0.3 * t))
    pulse = 0.65 + 0.35 * np.sin(2 * np.pi * (BPM / 60) * t) ** 2
    return x * pulse


def pad(chord, d):
    t = t_(d)
    x = np.zeros(len(t))
    for n_ in chord:
        for det in (-0.1, 0.1):
            x += saw(midi(n_ - 12) * 2 ** (det / 12), t)
    x = lowpass(x / 6, 1200)
    return x * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.3)


def pluck(n_, d=0.22):
    t = t_(d)
    f = midi(n_)
    x = saw(f, t) + 0.5 * saw(f * 1.005, t)
    return lowpass(x, 900 + 4000 * np.exp(-t / 0.05)) * env(len(t), 0.002, 0.09)


def bass(n_, d):
    t = t_(d)
    f = midi(n_)
    x = np.tanh(1.5 * (saw(f, t) + np.sin(2 * np.pi * f / 2 * t)))
    return lowpass(x, 500 + 1400 * np.exp(-t / 0.06)) * env(len(t), 0.003, 0.2)


# 0 – 4.33 s: tensión
place(mus, drone(4.4) * np.minimum(1, t_(4.4) / 0.4), 0.0, 0.35)
for k in range(3):
    place(sfx, footstep(), 0.05 + k * 0.28, 0.35)
place(sfx, impact(1.0), 0.60, 0.9, send=0.5)
place(sfx, braam(38, 3.2), 0.60, 0.55, send=0.3)
place(sfx, electric_crack(0.9), 0.60, 0.55, pan=0.15, send=0.35)
place(sfx, impact(0.7), 1.33, 0.6, send=0.5)
place(sfx, shimmer([74, 81, 86], 2.5), 1.33, 0.18, send=0.8)
for k in range(10):  # glitches mientras la calle se digitaliza
    place(sfx, blip(rng.uniform(800, 3000)), 1.6 + k * 0.14 + rng.uniform(0, 0.05), 0.12, pan=rng.uniform(-0.7, 0.7), send=0.3)
place(sfx, riser(1.33), 3.0, 0.55, send=0.3)
place(sfx, whoosh(0.7), 3.85, 0.4)

# 4.33 s: portal
place(sfx, impact(1.3), 4.33, 1.0, send=0.6)
place(sfx, sub_drop(), 4.33, 0.8)
place(sfx, shimmer([62, 69, 74, 77, 81], 3.0), 4.36, 0.25, send=0.9)

# 4.33 – 7 s: universo (pad + arpegio sin batería)
start = 4.33
for i in range(int((7.0 - start) / (BEAT * 4)) + 1):
    root, ch = PROG[i % 4]
    place(mus, pad(ch, BEAT * 4 + 0.3), start + i * BEAT * 4, 0.35, send=0.4)
k = 0
tt = start
while tt < 7.0:
    root, ch = PROG[int((tt - start) / (BEAT * 4)) % 4]
    place(mus, pluck(ch[k % 3] + 12), tt, 0.12, pan=0.4 if k % 2 else -0.4, send=0.35)
    k += 1
    tt += BEAT / 2
place(sfx, reverse_swell(1.2), 5.8, 0.35, send=0.5)

# 7 – 13 s: secuencia vertiginosa, batería completa
start = 7.0
nb = int((13.0 - start) / BEAT)
for b in range(nb):
    t0 = start + b * BEAT
    root, ch = PROG[(b // 4) % 4]
    place(mus, kick(), t0, 0.85)
    if b % 2 == 1:
        place(mus, clap(), t0, 0.35, send=0.25)
    place(mus, hat(), t0 + BEAT / 2, 0.25, pan=0.3)
    place(mus, hat(), t0 + BEAT / 4, 0.1, pan=-0.3)
    place(mus, hat(), t0 + 3 * BEAT / 4, 0.1, pan=-0.3)
    if b % 4 == 3:
        place(mus, hat(True), t0 + BEAT / 2, 0.18)
    for s in range(2):  # bajo en contratiempo
        place(mus, bass(root, BEAT / 2 * 0.9), t0 + BEAT / 2 * s + (BEAT / 4 if s == 0 else 0), 0.5)
    for s in range(4):
        place(mus, pluck(ch[(b * 4 + s) % 3] + 12), t0 + s * BEAT / 4, 0.11, pan=0.45 if s % 2 else -0.45, send=0.25)
    if b % 4 == 0:
        place(mus, pad(ch, BEAT * 4 + 0.2), t0, 0.28, send=0.3)
for cut in [7.0, 8.133, 9.267, 10.4, 11.533]:
    place(sfx, whoosh(0.45), cut - 0.2, 0.45, send=0.2)
    place(sfx, impact(0.35), cut, 0.3, send=0.3)
for k in range(24):  # datos / procesos
    place(sfx, blip(rng.choice([1200, 1600, 2000, 2400])), 7.2 + k * 0.24, 0.07, pan=rng.uniform(-0.8, 0.8), send=0.2)
place(sfx, riser(1.0, 400, 6000), 12.0, 0.4)

# 13 – 17 s: convergencia + voz en off (música baja)
place(sfx, riser(1.5, 150, 5000), 13.0, 0.6, send=0.4)
place(mus, drone(4.0) * np.minimum(1, t_(4.0) / 0.2), 13.0, 0.25)
place(sfx, impact(1.4), 14.5, 1.0, send=0.7)
place(sfx, braam(38, 3.0), 14.5, 0.45, send=0.4)
place(sfx, shimmer([62, 69, 74, 77, 81, 86], 3.5), 14.5, 0.3, send=1.0)
place(mus, pad([62, 65, 69], 2.6), 14.6, 0.3, send=0.5)

# 17 – 20 s: cierre
place(sfx, impact(1.2), 17.0, 0.9, send=0.7)
place(sfx, shimmer([74, 77, 81, 86, 89], 3.0), 17.0, 0.35, send=1.0)
place(mus, pad([62, 65, 69, 74], 3.0), 17.0, 0.32, send=0.6)
place(mus, sub_drop(2.0), 17.0, 0.5)

# ───────────── mezcla ─────────────
t_all = np.arange(N) / SR
duck = np.ones(N)
duck = np.where((t_all > 13.0) & (t_all < 17.0), 0.55, 1.0)
duck = lowpass(duck, 3)  # suavizar
mus *= duck[:, None]

wet_l = fftconv(wet[:, 0], IR_L)[:N]
wet_r = fftconv(wet[:, 1], IR_R)[:N]
mix = mus + sfx + np.stack([wet_l, wet_r], axis=1) * 0.35
mix[:, 0] = highpass(mix[:, 0], 25)
mix[:, 1] = highpass(mix[:, 1], 25)
fade = np.minimum(1, (DUR - t_all) / 1.2)
mix *= fade[:, None]
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.6) / np.tanh(1.6) * 0.95

data = (mix * 32767).astype(np.int16)
with wave.open(str(OUT / "banda_sonora.wav"), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(data.tobytes())
print("ok banda_sonora.wav")
