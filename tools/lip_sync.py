"""Phoneme-guided, energy-anchored lip-sync timeline for Studio Saku dialogue voice.

The private script contract (script-v0) is untouched. This module only turns the
phonemes Piper is about to speak (espeak IPA tokens) plus the synthesized waveform into
a small per-frame mouth timeline (jaw open 0..1, lip spread -1 rounded..+1 spread) that
the style layer consumes as internal render data. No story text is stored here.

Timing idea (no phoneme alignments are emitted by the free Indonesian Piper model):
  1. build a nominal phoneme timeline with simple duration weights,
  2. rescale it onto the real speech span detected from the waveform energy,
  3. dynamic-time-warp the nominal curve onto the measured energy envelope so vowel
     nuclei land on real loud lobes (linear stretch when that fails),
  4. sample one (open, wide) pair per video frame with fast-attack / slow-release
     smoothing, gated by the envelope so quiet moments close the mouth.

Modes: "phoneme-dtw" (default with phonemes), "phoneme" (linear stretch), "energy"
(no phonemes), "silent".
"""
from __future__ import annotations

import json
import math
import unicodedata
from pathlib import Path

# token -> (jaw open 0..1, spread -1..+1, nominal seconds)
VISEMES: dict[str, tuple[float, float, float]] = {
    "a": (.88, .10, .115), "ɑ": (.86, .05, .115), "ʌ": (.70, .0, .10),
    "e": (.55, .45, .105), "ɛ": (.62, .45, .105), "ə": (.42, .15, .080),
    "i": (.32, .80, .100), "ɪ": (.34, .70, .090),
    "o": (.66, -.55, .105), "ɔ": (.70, -.50, .105), "ʊ": (.34, -.75, .090), "u": (.28, -.85, .100),
    "aɪ": (.70, .30, .160), "aʊ": (.62, -.20, .160), "ɔɪ": (.62, -.10, .160),
    "eɪ": (.52, .55, .150), "oʊ": (.52, -.60, .150),
    "p": (.0, .0, .060), "b": (.04, .0, .060), "m": (.0, .0, .070),
    "f": (.10, .15, .075), "v": (.10, .15, .070),
    "s": (.14, .70, .085), "z": (.14, .70, .075), "ʃ": (.16, .60, .085), "ʒ": (.16, .60, .075),
    "t": (.20, .25, .060), "d": (.20, .25, .055), "n": (.22, .15, .060),
    "l": (.30, .25, .060), "r": (.28, .10, .060),
    "k": (.24, .0, .060), "g": (.24, .0, .055), "ŋ": (.22, .0, .065),
    "h": (.34, .05, .065), "w": (.24, -.70, .065), "j": (.26, .60, .060),
    "tʃ": (.15, .60, .090), "dʒ": (.15, .60, .085), "ɲ": (.22, .15, .065), "ʔ": (.05, .0, .040),
}
PAUSES: dict[str, float] = {" ": .075, ",": .10, ".": .17, "?": .17, "!": .17, ";": .11, ":": .11,
                            "…": .17, "-": .05, "—": .08}
IGNORED = {"ˈ", "ˌ", "̃", "ˑ"}
VOWEL_CHARS = set("aeiouəɛɔɪʊɑʌæ")


def _strip_marks(token: str) -> str:
    return "".join(ch for ch in token if unicodedata.category(ch) != "Mn")


def _lookup(token: str) -> tuple[float, float, float]:
    if token in VISEMES:
        return VISEMES[token]
    base = token.replace("ː", "")
    if base in VISEMES:
        o, w, d = VISEMES[base]
        return (o, w, d * 1.25)
    for ch in base:
        if ch in VISEMES and ch not in ("w", "j", "h"):
            return VISEMES[ch]
    if any(ch in VOWEL_CHARS for ch in base):
        return (.48, .15, .11)
    return (.18, .0, .055)


def _build_units(phones: list[str]) -> tuple[list[tuple[float, float, float, float, bool]], float]:
    units: list[tuple[float, float, float, float, bool]] = []
    t = 0.0
    for raw in phones:
        token = _strip_marks(str(raw)) if len(str(raw)) > 1 else str(raw)
        if not token or token in IGNORED:
            continue
        if token in PAUSES:
            d = PAUSES[token]
            units.append((t, t + d, 0.0, 0.0, False))
            t += d
            continue
        o, w, d = _lookup(token)
        vowel = o >= .38 and token not in ("w", "j", "h", "ɲ", "ʔ")
        units.append((t, t + d, o, w, vowel))
        t += d
    return units, t


def _rms_curve(samples, rate: int, win: float = .030, hop: float = .005):
    n = len(samples)
    if n <= 0:
        return [], []
    win_n = max(1, int(win * rate))
    hop_n = max(1, int(hop * rate))
    prefix = [0.0] * (n + 1)
    acc = 0.0
    for i in range(n):
        x = float(samples[i])
        acc += x * x
        prefix[i + 1] = acc
    times: list[float] = []
    vals: list[float] = []
    pos = 0
    while pos < n:
        a = pos
        b = min(n, pos + win_n)
        mean_sq = (prefix[b] - prefix[a]) / max(1, b - a)
        times.append((a + b) / (2.0 * rate))
        vals.append(math.sqrt(max(0.0, mean_sq)))
        pos += hop_n
    return times, vals


def _interp(times: list[float], vals: list[float], t: float) -> float:
    if not times:
        return 0.0
    if t <= times[0]:
        return vals[0]
    if t >= times[-1]:
        return vals[-1]
    lo, hi = 0, len(times) - 1
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if times[mid] <= t:
            lo = mid
        else:
            hi = mid
    span = times[hi] - times[lo]
    if span <= 1e-9:
        return vals[lo]
    u = (t - times[lo]) / span
    return vals[lo] + (vals[hi] - vals[lo]) * u


def _speech_span(times: list[float], vals: list[float]) -> tuple[float, float]:
    if not vals:
        return 0.0, 0.0
    mx = max(vals)
    if mx <= 0:
        return 0.0, 0.0
    thr = max(mx * 0.12, 25.0)
    first = next((i for i, v in enumerate(vals) if v >= thr), None)
    if first is None:
        return 0.0, 0.0
    last = next(i for i in range(len(vals) - 1, -1, -1) if vals[i] >= thr)
    return times[first], times[last]


def _moving_avg(vals: list[float], width: int) -> list[float]:
    n = len(vals)
    if width <= 1 or n == 0:
        return list(vals)
    half = width // 2
    prefix = [0.0] * (n + 1)
    for i, v in enumerate(vals):
        prefix[i + 1] = prefix[i] + v
    out = []
    for i in range(n):
        a = max(0, i - half)
        b = min(n, i + half + 1)
        out.append((prefix[b] - prefix[a]) / (b - a))
    return out


def _dtw_warp(units, total: float, times, env, s0: float, s1: float, step: float = .01):
    """Monotone dynamic-time-warp from the nominal phoneme timeline to the real
    energy envelope (both resampled at ``step`` seconds). Vowel nuclei in the nominal
    curve attract the loud energy lobes of the waveform, so slow and fast syllables both
    land on their measured peaks even when the peak count differs from the vowel count."""
    n = max(2, int(total / step) + 1)
    m = max(2, int((s1 - s0) / step) + 1)
    nom = [0.0] * n
    cur = 0
    for i in range(n):
        t = i * step
        while cur < len(units) - 1 and units[cur][1] < t:
            cur += 1
        u = units[cur]
        if u[0] - 1e-9 <= t <= u[1] + 1e-9 and u[2] > 0:
            nom[i] = u[2] if u[4] else u[2] * 0.30
    real = [min(1.0, _interp(times, env, s0 + j * step)) for j in range(m)]
    inf = float("inf")
    prev = [inf] * m
    back = bytearray(n * m)
    prev[0] = (nom[0] - real[0]) ** 2
    for i in range(1, n):
        cur_row = [inf] * m
        ni = nom[i]
        base = i * m
        cur_row[0] = prev[0] + (ni - real[0]) ** 2
        back[base] = 1
        for j in range(1, m):
            c = (ni - real[j]) ** 2
            diag = prev[j - 1]
            up = prev[j]
            left = cur_row[j - 1]
            if diag <= up and diag <= left:
                cur_row[j] = diag + c
                back[base + j] = 0
            elif up <= left:
                cur_row[j] = up + c
                back[base + j] = 1
            else:
                cur_row[j] = left + c
                back[base + j] = 2
        prev = cur_row
    acc = [0.0] * n
    cnt = [0] * n
    i, j = n - 1, m - 1
    while True:
        acc[i] += j
        cnt[i] += 1
        if i == 0 and j == 0:
            break
        b = back[i * m + j]
        if b == 0:
            i -= 1
            j -= 1
        elif b == 1:
            i -= 1
        else:
            j -= 1
    values = [s0 + (acc[k] / max(1, cnt[k])) * step for k in range(n)]
    values[0] = s0
    values[-1] = s1
    for k in range(1, n):
        if values[k] < values[k - 1]:
            values[k] = values[k - 1]
    values = [min(s1, max(s0, v)) for v in values]

    def warp(t: float) -> float:
        if t <= 0:
            return s0
        if t >= total:
            return s1
        x = t / step
        k = int(x)
        if k >= n - 1:
            return values[-1]
        u = x - k
        return values[k] + (values[k + 1] - values[k]) * u
    return warp


def _clamp(v: float, lo: float, hi: float) -> float:
    return lo if v < lo else hi if v > hi else v


def line_targets(phones, samples, rate: int, start: float, fps: int, k0: int, k1: int):
    """Per-frame (open, wide) targets for one cue plus the mode label used."""
    times, vals = _rms_curve(samples, rate)
    s0, s1 = _speech_span(times, vals)
    if s1 - s0 < 0.05:
        return [0.0] * (k1 - k0), [0.0] * (k1 - k0), "silent"
    peak_rms = max(vals) or 1.0
    env = [min(1.0, v / (peak_rms * 0.85)) for v in vals]

    warped = None
    mode = "energy"
    if phones:
        units, total = _build_units(phones)
        if total > 0 and units:
            def linear(t: float) -> float:
                return s0 + (t / total) * (s1 - s0)

            warp = linear
            mode = "phoneme"
            try:
                warp = _dtw_warp(units, total, times, env, s0, s1)
                mode = "phoneme-dtw"
            except Exception:
                warp = linear
                mode = "phoneme"
            warped = [(warp(u[0]), warp(u[1]), u[2], u[3], u[4]) for u in units]

    targets_o: list[float] = []
    targets_w: list[float] = []
    cursor = 0
    for k in range(k0, k1):
        lt = k / fps - start
        if lt < s0 - 0.03 or lt > s1 + 0.03:
            targets_o.append(0.0)
            targets_w.append(0.0)
            continue
        envn = _interp(times, env, lt)
        if warped is not None:
            while cursor < len(warped) - 1 and warped[cursor][1] < lt:
                cursor += 1
            u = warped[cursor] if warped and warped[cursor][0] <= lt <= warped[cursor][1] + 1e-6 else None
            if u is None:
                u = warped[cursor] if warped and cursor < len(warped) and warped[cursor][0] <= lt else None
            if u is None:
                targets_o.append(0.0)
                targets_w.append(0.0)
                continue
            o, w = u[2], u[3]
            if u[4] or o >= 0.30:
                gate = min(1.0, envn / 0.55)
                o = o * (0.58 + 0.42 * gate)
                if envn < 0.08:
                    o = min(o, (envn / 0.08) * 0.15)
            elif o > 0:
                o = o * (0.55 + 0.45 * min(1.0, envn / 0.5))
            targets_o.append(_clamp(o, 0.0, 1.0))
            targets_w.append(_clamp(w, -1.0, 1.0))
        else:
            e = _clamp((envn - 0.06) / 0.62, 0.0, 1.0)
            targets_o.append(e * 0.78)
            targets_w.append(0.0)
    return targets_o, targets_w, mode


def build_lipsync(scene: dict, line_samples: list[dict], phoneme_lines: list[list[str]] | None,
                  fps: int = 24) -> dict:
    """Return the per-frame mouth timeline for the whole scene (no text inside)."""
    duration = float(scene.get("duration_seconds") or 12)
    fps = int(fps)
    count = int(math.ceil(duration * fps - 1e-6))
    opens = [0.0] * count
    wides = [0.0] * count
    modes: list[str] = []
    lines = scene.get("lines", [])
    dt = 1.0 / fps
    for index, item in enumerate(line_samples):
        if index >= len(lines):
            break
        samples = item["samples"]
        rate = int(item.get("rate", 44100))
        start = float(item["start"])
        end = float(item["end"])
        k0 = max(0, int(math.ceil(start * fps - 1e-9)))
        k1 = min(count, int(math.floor(end * fps + 1e-9)))
        if k1 <= k0:
            continue
        phones = phoneme_lines[index] if phoneme_lines and index < len(phoneme_lines) else None
        tgt_o, tgt_w, mode = line_targets(phones, samples, rate, start, fps, k0, k1)
        modes.append(mode)
        o = 0.0
        w = 0.0
        for offset, (to, tw) in enumerate(zip(tgt_o, tgt_w)):
            ao = 1.0 - math.exp(-dt / (0.028 if to > o else 0.055))
            aw = 1.0 - math.exp(-dt / 0.060)
            o += (to - o) * ao
            w += (tw - w) * aw
            k = k0 + offset
            opens[k] = round(_clamp(o, 0.0, 1.0), 3)
            wides[k] = round(_clamp(w, -1.0, 1.0), 3)
    if not modes:
        summary = "silent"
    elif len(set(modes)) == 1:
        summary = modes[0]
    else:
        summary = "mixed"
    return {
        "version": 1,
        "fps": fps,
        "frame_count": count,
        "mode": summary,
        "lines": len(modes),
        "open": opens,
        "wide": wides,
    }


def write_lipsync(lip: dict, path: Path) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(lip, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return path
