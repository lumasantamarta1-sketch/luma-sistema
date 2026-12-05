"""Sintetiza la música y los efectos de sonido de los videos de Lumi.

Todo se genera desde cero con numpy (sin samples externos), así que
no hay problemas de derechos de autor. Uso:  python3 scripts/sintetizar_audio.py
"""
import wave
from pathlib import Path

import numpy as np

SR = 44100
OUT = Path(__file__).resolve().parent.parent / "public" / "audio"
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)


def t_(dur):
    return np.arange(int(dur * SR)) / SR


def save(name, x, peak=0.9):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    m = np.max(np.abs(x)) or 1
    x = x / m * peak
    data = (x * 32767).astype(np.int16)
    with wave.open(str(OUT / name), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())
    print("ok", name, f"{len(x) / SR:.2f}s")


def lowpass(x, cutoff):
    """Filtro pasa-bajos de un polo; cutoff puede ser escalar o arreglo (Hz)."""
    cutoff = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = 1 - np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def env(n, attack=0.005, decay=0.2):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / decay)
    return e


def midi(n):
    return 440 * 2 ** ((n - 69) / 12)


# ───────────────────────── Efectos ─────────────────────────

def whoosh():
    d = 0.55
    n = int(d * SR)
    noise = rng.standard_normal(n)
    sweep = np.concatenate([np.geomspace(300, 6000, n // 2), np.geomspace(6000, 800, n - n // 2)])
    x = lowpass(noise, sweep) - lowpass(noise, sweep * 0.25)
    shape = np.sin(np.linspace(0, np.pi, n)) ** 2
    return x * shape


def pop():  # mensaje que llega
    t = t_(0.12)
    f = 950 * np.exp(-t * 18) + 380
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.04)


def send():  # mensaje que sale
    t = t_(0.12)
    f = 500 + 900 * (1 - np.exp(-t * 30))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.045)


def bell(freq, dur, decay):
    t = t_(dur)
    x = sum(a * np.sin(2 * np.pi * freq * h * t) for h, a in [(1, 1), (2.01, 0.35), (3.02, 0.12), (4.2, 0.06)])
    return x * env(len(t), 0.002, decay)


def ding():  # notificación
    a = bell(midi(88), 0.6, 0.18)
    b = bell(midi(93), 0.6, 0.25)
    out = np.zeros(int(0.75 * SR))
    out[: len(a)] += a
    off = int(0.09 * SR)
    out[off: off + len(b)] += b
    return out


def impact():  # golpe del gancho
    t = t_(0.9)
    f = 110 * np.exp(-t * 7) + 38
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.001, 0.32)
    click = rng.standard_normal(len(t)) * env(len(t), 0.0005, 0.012)
    air = lowpass(rng.standard_normal(len(t)), 2500) * env(len(t), 0.001, 0.15) * 0.6
    return boom * 1.0 + click * 0.5 + air


def stamp():  # sello "VENTA PERDIDA"
    t = t_(0.5)
    thud = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t * 12) + 45) / SR) * env(len(t), 0.001, 0.09)
    slap = lowpass(rng.standard_normal(len(t)), 3500) * env(len(t), 0.0005, 0.03)
    # dos notas descendentes de "error"
    t2 = t_(0.45)
    e1 = np.sign(np.sin(2 * np.pi * midi(64) * t2)) * env(len(t2), 0.003, 0.12) * 0.12
    e2 = np.sign(np.sin(2 * np.pi * midi(58) * t2)) * env(len(t2), 0.003, 0.18) * 0.12
    out = np.zeros(int(1.0 * SR))
    out[: len(t)] += thud + slap * 0.7
    o = int(0.12 * SR)
    out[o: o + len(t2)] += lowpass(e1, 2500)
    o = int(0.3 * SR)
    out[o: o + len(t2)] += lowpass(e2, 2500)
    return out


def success():  # acorde brillante de "venta cerrada" / botón
    out = np.zeros(int(1.3 * SR))
    for i, n in enumerate([72, 76, 79, 84]):
        b = bell(midi(n), 0.9, 0.35) * (0.9 - i * 0.1)
        o = int(i * 0.07 * SR)
        out[o: o + len(b)] += b
    return out


def conteo():  # ticks acelerando para los contadores
    d = 1.6
    out = np.zeros(int(d * SR))
    tk = bell(2400, 0.03, 0.006)
    times = np.cumsum(np.geomspace(0.03, 0.11, 22))
    times = times[times < d - 0.05]
    for i, tt in enumerate(times):
        o = int(tt * SR)
        out[o: o + len(tk)] += tk * (0.6 + 0.4 * (i % 2))
    return out


# ───────────────────────── Música ─────────────────────────
# Pop electrónico optimista, 118 BPM, progresión C – G – Am – F.

def musica(dur=21.0):
    bpm = 118
    beat = 60 / bpm
    n = int(dur * SR)
    L = np.zeros(n)
    R = np.zeros(n)
    prog = [(48, [60, 64, 67, 72]), (43, [59, 62, 67, 71]), (45, [60, 64, 69, 72]), (41, [60, 65, 69, 72])]
    total_beats = int(dur / beat)

    def add(sig, start, pan=0.0, gain=1.0):
        s = int(start * SR)
        if s >= n:
            return
        sig = sig[: n - s] * gain
        L[s: s + len(sig)] += sig * (1 - max(0, pan))
        R[s: s + len(sig)] += sig * (1 + min(0, pan))

    # bombo
    kt = t_(0.35)
    kick = np.sin(2 * np.pi * np.cumsum(150 * np.exp(-kt * 30) + 48) / SR) * env(len(kt), 0.001, 0.12)
    # hi-hat
    ht = t_(0.06)
    hat = (rng.standard_normal(len(ht)) - lowpass(rng.standard_normal(len(ht)), 7000)) * env(len(ht), 0.0005, 0.015)
    # clap
    ct = t_(0.25)
    clap = (rng.standard_normal(len(ct)) - lowpass(rng.standard_normal(len(ct)), 1200)) * env(len(ct), 0.001, 0.06)

    # sidechain (bombeo) global
    pump = np.ones(n)
    for b in range(total_beats + 1):
        s = int(b * beat * SR)
        seg = 1 - 0.55 * np.exp(-np.arange(int(beat * SR)) / SR / 0.09)
        pump[s: s + len(seg)] = seg[: max(0, min(len(seg), n - s))]

    pad_L = np.zeros(n)
    pad_R = np.zeros(n)
    for b in range(total_beats):
        bar = b // 4
        root, chord = prog[bar % 4]
        start = b * beat
        intro = b < 4  # primer compás: sin bombo para que el gancho respire
        if not intro:
            add(kick, start, gain=0.9)
        if b % 2 == 1 and not intro:
            add(clap, start, gain=0.35)
        add(hat, start + beat / 2, pan=0.3, gain=0.22)
        if not intro:
            add(hat, start, pan=-0.3, gain=0.12)
        # bajo: corcheas en la raíz
        for k in range(2):
            bt = t_(beat / 2 * 0.9)
            f = midi(root - 12 + 12)
            saw = 2 * ((f * bt) % 1) - 1
            bass = lowpass(saw, 600) * env(len(bt), 0.004, 0.18)
            add(bass, start + k * beat / 2, gain=0.55 if not intro else 0.3)
        # arpegio pluck en semicorcheas
        for k in range(4):
            note = chord[(b * 4 + k) % 4] + 12
            pt = t_(0.22)
            f = midi(note)
            pl = (np.sin(2 * np.pi * f * pt) + 0.3 * np.sign(np.sin(2 * np.pi * f * pt))) * env(len(pt), 0.002, 0.07)
            add(lowpass(pl, 3200), start + k * beat / 4, pan=0.35 if k % 2 else -0.35, gain=0.16)
        # pad: un acorde por compás
        if b % 4 == 0:
            pd = 4 * beat
            ptt = t_(pd)
            sig = np.zeros(len(ptt))
            for note in chord:
                for det in (-0.12, 0.12):
                    f = midi(note) * 2 ** (det / 12)
                    sig += 2 * ((f * ptt) % 1) - 1
            sig = lowpass(sig / 8, 1400) * np.minimum(1, ptt / 0.25) * np.minimum(1, (pd - ptt) / 0.2)
            s = int(start * SR)
            e = min(n, s + len(sig))
            pad_L[s:e] += sig[: e - s]
            pad_R[s:e] += np.roll(sig, 300)[: e - s]

    L += pad_L * pump * 0.5
    R += pad_R * pump * 0.5
    fade = np.minimum(1, (dur - t_(dur)) / 1.0)
    return np.stack([L * fade, R * fade], axis=1)


if __name__ == "__main__":
    save("whoosh.wav", whoosh(), 0.6)
    save("pop.wav", pop(), 0.6)
    save("send.wav", send(), 0.5)
    save("ding.wav", ding(), 0.55)
    save("impact.wav", impact(), 0.95)
    save("stamp.wav", stamp(), 0.9)
    save("success.wav", success(), 0.6)
    save("conteo.wav", conteo(), 0.45)
    save("musica.wav", musica(), 0.85)
