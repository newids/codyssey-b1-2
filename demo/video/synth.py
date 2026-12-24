"""배경 음악과 효과음 합성. 녹음된 음원을 쓰지 않고 numpy로 파형을 직접 만든다.

음악은 100 BPM이라 한 마디가 2.4초다. 효과음의 음 높이도 음악과 같은 F장조 5음계를 쓴다.
codyssey-b5-2의 demo/video/synth.py에서 가져와 곡을 새로 썼다.
"""

from __future__ import annotations

import numpy as np

RATE = 44100
BAR, EIGHTH = 2.4, 0.3
SCALE = (65, 67, 69, 72, 74, 77, 79, 81)  # F장조 5음계(MIDI 번호)
# 화음 넷을 한 마디씩 돈다: 밑음, 그 위의 네 음
CHORDS = ((46, (58, 62, 65, 69)), (48, (58, 60, 64, 67)), (45, (57, 60, 64, 67)), (38, (57, 60, 65, 69)))
FLIGHT = ((46, (58, 62, 65, 72)), (43, (58, 62, 65, 69)), (41, (57, 60, 64, 72)), (48, (58, 60, 65, 67)))
HOME = (41, (57, 60, 64, 67))
STABS = (0, 3, 6)  # 건반이 화음을 짚는 8분음표 자리
ARPS = ((0, 2, 1, 3, 2, 1, 3, 2), (0, 1, 2, 3, 2, 3, 1, 2), (3, 2, 1, 0, 1, 2, 3, 1))


def hertz(midi: float) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)


def times(seconds: float) -> np.ndarray:
    return np.arange(int(seconds * RATE)) / RATE


def fade_ends(wave: np.ndarray, head=0.003, tail=0.01) -> np.ndarray:
    """양 끝을 부드럽게 줄여 딱딱거리는 잡음을 막는다."""
    t = np.arange(len(wave)) / RATE
    return wave * np.clip(t / head, 0, 1) * np.clip((t[-1] - t) / tail, 0, 1)


def band_noise(seconds: float, low: float, high: float, seed: int) -> np.ndarray:
    size = int(seconds * RATE)
    spectrum = np.fft.rfft(np.random.default_rng(seed).standard_normal(size))
    freq = np.fft.rfftfreq(size, 1 / RATE)
    shape = 1 / (1 + (low / np.maximum(freq, 1)) ** 4) / (1 + (freq / high) ** 4)
    wave = np.fft.irfft(spectrum * shape, size)
    return wave / np.max(np.abs(wave))


def add(track: np.ndarray, wave: np.ndarray, at: float, gain=1.0, pan=0.0) -> None:
    """미리 잡아 둔 스테레오 트랙(2, n)에 소리를 더한다. 길어서 복사하지 않고 제자리에서 더한다."""
    start = max(0, int(at * RATE))
    piece = wave[:max(0, track.shape[1] - start)]
    angle = (pan + 1) * np.pi / 4
    track[0, start:start + len(piece)] += piece * gain * np.cos(angle)
    track[1, start:start + len(piece)] += piece * gain * np.sin(angle)


# ---- 효과음 ----
def bell(midi: float, seconds: float, partials=((1, 1, 1), (2.76, 0.3, 2.2), (5.4, 0.12, 4))) -> np.ndarray:
    t = times(seconds)
    return fade_ends(sum(amp * np.sin(2 * np.pi * hertz(midi) * ratio * t) * np.exp(-t * speed * 5 / seconds)
                         for ratio, amp, speed in partials))


def sweep(start: float, end: float, seconds: float, decay: float) -> np.ndarray:
    t = times(seconds)
    freq = end + (start - end) * np.exp(-t * 30)
    return fade_ends(np.sin(2 * np.pi * np.cumsum(freq) / RATE) * np.exp(-t * decay))


def whoosh(seconds: float) -> np.ndarray:
    """낮은 소리에서 높은 소리로 넘어가는 바람 소리."""
    p = np.linspace(0, 1, int(seconds * RATE))
    low, high = band_noise(seconds, 200, 700, 5), band_noise(seconds, 900, 2800, 6)
    return (low * (1 - p) + high * p) * np.sin(np.pi * p ** 0.8) ** 2


def shimmer(seconds: float) -> np.ndarray:
    """결과 목록에 빛이 스치는 동안 이어지는 짧은 음들."""
    wave = np.zeros(int((seconds + 0.3) * RATE))
    picks = np.random.default_rng(9).integers(3, len(SCALE), int(seconds / 0.08))
    for i, pick in enumerate(picks):
        note = bell(SCALE[pick] + 12, 0.16)
        start = int(i * 0.08 * RATE)
        wave[start:start + len(note)] += note * 0.5
    return wave


def error() -> np.ndarray:
    t = times(0.34)
    tone = sum(np.sin(2 * np.pi * hertz(note) * k * t) / k ** 2 for note in (50, 51) for k in (1, 2, 3))
    return fade_ends(tone * 0.5 * ((t < 0.12) | (t > 0.17)) * np.exp(-t * 5), tail=0.05)


def effect(kind: str, value: float) -> tuple[np.ndarray, float]:
    """소리 이름과 값으로 파형과 음량을 고른다."""
    pick = int(value) % len(SCALE)
    if kind == "key":
        return fade_ends(band_noise(0.035, 1500 + 250 * (value % 3), 5000, int(value) % 7) * np.exp(-times(0.035) * 130), 0.001), 0.28
    if kind == "pop":
        return sweep(hertz(SCALE[pick]) * 0.6, hertz(SCALE[pick]), 0.22, 16), 0.26
    if kind == "tick":
        return bell(SCALE[pick] + 12, 0.18), 0.12
    if kind == "whoosh":
        return whoosh(value), 0.26
    if kind == "shimmer":
        return shimmer(value), 0.14
    if kind == "chime":
        first, second = bell(SCALE[pick], 1.4), bell(SCALE[pick + 3], 1.3)
        return first + np.pad(second, (len(first) - len(second), 0)), 0.15
    if kind == "error":
        return error(), 0.15
    simple = {"land": (lambda: sweep(190, 58, 0.4, 10), 0.5), "tap": (lambda: sweep(260, 95, 0.2, 20), 0.36),
              "lock": (lambda: sweep(420, 147, 0.2, 18) + bell(86, 0.2) * 0.35, 0.28),
              "strike": (lambda: whoosh(0.28), 0.22)}
    if kind not in simple:
        raise ValueError(f"모르는 효과음: {kind}")
    make, gain = simple[kind]
    return make(), gain


def effects(cues: list, total: float) -> np.ndarray:
    track = np.zeros((2, int(total * RATE)))
    ready: dict = {}
    for i, (at, kind, value) in enumerate(cues):
        if (kind, value) not in ready:
            ready[kind, value] = effect(kind, value)
        wave, gain = ready[kind, value]
        add(track, wave, at, gain, pan=0.25 * np.sin(i * 1.7))
    return track


# ---- 배경 음악 ----
def pad(notes, seconds: float) -> np.ndarray:
    t = times(seconds + 1.2)
    wave = sum(np.sin(2 * np.pi * hertz(note + cents) * k * t + k) / k ** 2.4
               for note in notes for cents in (-0.06, 0.05) for k in (1, 2, 3, 4))
    return wave * np.clip(t / 0.9, 0, 1) * np.clip((t[-1] - t) / 1.2, 0, 1) / len(notes)


def pluck(midi: float) -> np.ndarray:
    t = times(0.9)
    return fade_ends(sum(np.sin(2 * np.pi * hertz(midi) * k * t) * np.exp(-t * (4 + 3 * k)) / k ** 1.5 for k in range(1, 6)))


def bass(midi: float, seconds: float) -> np.ndarray:
    t = times(seconds)
    return fade_ends((np.sin(2 * np.pi * hertz(midi) * t) + 0.35 * np.sin(4 * np.pi * hertz(midi) * t)) * np.exp(-t * 1.4), 0.01, 0.05)


def keys(notes, seconds: float) -> np.ndarray:
    """전기 피아노 느낌의 화음. 배음을 살짝 흔들어 유리 같은 울림을 낸다."""
    t = times(seconds)
    wave = sum(np.sin(2 * np.pi * hertz(note) * t + 1.1 * np.exp(-t * 7) * np.sin(4 * np.pi * hertz(note) * t)) for note in notes)
    return fade_ends(wave * np.exp(-t * 2.6) / len(notes), 0.006, 0.08)


def reverb(track: np.ndarray, seconds=1.8, amount=0.22) -> np.ndarray:
    size = 1 << int(np.ceil(np.log2(track.shape[1] + seconds * RATE)))
    result = []
    for channel, wave in enumerate(track):
        room = band_noise(seconds, 250, 4500, 40 + channel) * np.exp(-times(seconds) * 3.4)
        room = room / np.sqrt(np.sum(room ** 2))
        wet = np.fft.irfft(np.fft.rfft(wave, size) * np.fft.rfft(room, size), size)[:len(wave)]
        result.append(wave + amount * wet)
    return np.array(result)


def drums(track: np.ndarray, at: float) -> None:
    for beat in range(4):
        add(track, sweep(130, 48, 0.3, 13), at + beat * 2 * EIGHTH, 0.3 if beat % 2 == 0 else 0.16)
    clap = fade_ends(band_noise(0.12, 900, 4000, 12) * np.exp(-times(0.12) * 38), 0.001)
    hat = fade_ends(band_noise(0.05, 6000, 12000, 3) * np.exp(-times(0.05) * 90), 0.001)
    for beat in (1, 3):
        add(track, clap, at + beat * 2 * EIGHTH, 0.1)
    for i in range(1, 8, 2):
        add(track, hat, at + i * EIGHTH, 0.05, pan=0.3)


def music(total: float, marks: dict[str, float]) -> np.ndarray:
    """장면에 맞춰 악기를 늘리고 줄인다. marks: 쌓기, 박자, 비행, 재개, 마무리의 시작 시각."""
    track = np.zeros((2, int(total * RATE)))
    last = int((total - BAR * 1.2) // BAR)   # 마지막 화음이 울리다 사라질 시간을 남긴다
    for bar in range(last + 1):
        at, is_flying = bar * BAR, marks["비행"] <= bar * BAR < marks["재개"]
        root, notes = HOME if bar == last else (FLIGHT if is_flying else CHORDS)[bar % 4]
        add(track, pad(notes, BAR * (1.6 if bar == last else 1)), at, 0.2 if is_flying else 0.13)
        if bar == last:
            add(track, keys((*notes, 77), 2.6), at, 0.3)
            add(track, bass(root, 2.4), at, 0.3)
            break
        for i in STABS if at >= marks["쌓기"] and not is_flying else STABS[:1]:
            add(track, keys(notes, 1.2), at + i * EIGHTH, 0.2 if i else 0.26, pan=-0.15)
        for i, step in enumerate(ARPS[(bar // 4) % len(ARPS)]):
            if at >= marks["쌓기"] or i % 2 == 0:
                add(track, pluck(notes[step] + 12), at + i * EIGHTH, 0.1 if i % 4 else 0.13, pan=0.5 if i % 2 else -0.5)
        if at >= marks["쌓기"] and not is_flying:
            add(track, bass(root, BAR * 0.6), at, 0.28)
            add(track, bass(root, BAR * 0.25), at + 5 * EIGHTH, 0.18)
        if marks["박자"] <= at < marks["마무리"] and not is_flying:
            drums(track, at)
    t = np.arange(track.shape[1]) / RATE
    return reverb(track) * np.clip(t / 1.0, 0, 1) * np.clip((total - t) / 1.6, 0, 1)
