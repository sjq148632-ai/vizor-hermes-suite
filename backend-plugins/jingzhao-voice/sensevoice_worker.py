# -*- coding: utf-8 -*-
"""Resident SenseVoice int8 STT worker (runs inside an isolated Python venv).

Reads single-line JSON commands from stdin and writes single-line JSON responses
to stdout so Hermes can transcribe audio in ~80 ms without paying cold-load cost
on every utterance.
"""

from __future__ import annotations

import base64
import json
import os
import sys
import traceback
from pathlib import Path

import av
import numpy as np
import sherpa_onnx

SAMPLE_RATE = 16000
WORKER_DIR = Path(__file__).resolve().parent
HOTWORDS_FILE = WORKER_DIR / "hotwords.json"
VOICE_ROOT = Path(os.environ.get("VIZOR_VOICE_ROOT") or (Path.home() / ".vizor-voice"))
SV_DIR = Path(
    os.environ.get("SENSEVOICE_MODEL_DIR")
    or (VOICE_ROOT / "models" / "sensevoice" / "sensevoice-onnx")
)
SV_MODEL = SV_DIR / "model.int8.onnx"
SV_TOKENS = SV_DIR / "tokens.txt"

try:
    from pypinyin import lazy_pinyin as _lazy_pinyin
except Exception:
    _lazy_pinyin = None

_hw_mtime: float = -1.0
_hw_exact: list[tuple[str, str]] = []
_hw_pinyin: list[tuple[list[set[str]], str]] = []


def _reload_hotwords() -> None:
    """Hot-reload hotwords.json whenever mtime changes (<0.1 ms)."""
    global _hw_mtime, _hw_exact, _hw_pinyin
    if not HOTWORDS_FILE.is_file():
        return
    try:
        mtime = HOTWORDS_FILE.stat().st_mtime
        if mtime == _hw_mtime:
            return
        data = json.loads(HOTWORDS_FILE.read_text(encoding="utf-8"))
        exact_map = data.get("exact") or {}
        # Longest source phrase first so shorter substrings never shadow longer ones.
        _hw_exact = sorted(
            [(str(k), str(v)) for k, v in exact_map.items() if k and v],
            key=lambda kv: len(kv[0]),
            reverse=True,
        )
        rules: list[tuple[list[set[str]], str]] = []
        for item in data.get("pinyin_rules") or []:
            pat = item.get("pattern")
            rep = str(item.get("replace") or "")
            if isinstance(pat, list) and len(pat) >= 2 and rep:
                slots = [
                    {tok.strip().lower() for tok in str(slot).split("|") if tok.strip()}
                    for slot in pat
                ]
                if all(slots):
                    rules.append((slots, rep))
        _hw_pinyin = rules
        _hw_mtime = mtime
    except Exception as exc:
        sys.stderr.write(f"[hotwords] reload failed: {exc}\n")
        sys.stderr.flush()


def _apply_hotwords(text: str) -> str:
    if not text:
        return text
    _reload_hotwords()
    for src, dst in _hw_exact:
        if src in text:
            text = text.replace(src, dst)
    if _lazy_pinyin is not None and _hw_pinyin:
        # Map each Chinese character to its index & tone-less pinyin.
        han_pos: list[tuple[int, str]] = []
        for idx, ch in enumerate(text):
            if "\u4e00" <= ch <= "\u9fff":
                py = _lazy_pinyin(ch)
                if py:
                    han_pos.append((idx, py[0].lower()))
        if han_pos:
            replacements: list[tuple[int, int, str]] = []
            used = [False] * len(han_pos)
            for slots, rep in _hw_pinyin:
                n = len(slots)
                if len(han_pos) < n:
                    continue
                i = 0
                while i <= len(han_pos) - n:
                    if any(used[i : i + n]):
                        i += 1
                        continue
                    # Ensure characters are contiguous in the original string.
                    span_ok = all(han_pos[i + k + 1][0] == han_pos[i + k][0] + 1 for k in range(n - 1))
                    if span_ok and all(han_pos[i + k][1] in slots[k] for k in range(n)):
                        start_idx = han_pos[i][0]
                        end_idx = han_pos[i + n - 1][0] + 1
                        if text[start_idx:end_idx] != rep:
                            replacements.append((start_idx, end_idx, rep))
                            for k in range(i, i + n):
                                used[k] = True
                        i += n
                    else:
                        i += 1
            if replacements:
                replacements.sort(key=lambda r: r[0], reverse=True)
                for s_i, e_i, rep in replacements:
                    text = text[:s_i] + rep + text[e_i:]
    return text


def _emit(obj: dict) -> None:
    sys.stdout.write(json.dumps(obj, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def _decode_file_16k(path: str) -> np.ndarray:
    """Decode any audio container (webm/opus/ogg/wav/m4a/mp3/flac) to 16 kHz mono float32."""
    chunks: list[np.ndarray] = []
    resampler = av.AudioResampler(format="flt", layout="mono", rate=SAMPLE_RATE)
    with av.open(path) as container:
        audio_streams = [s for s in container.streams if s.type == "audio"]
        if not audio_streams:
            return np.zeros(0, dtype=np.float32)
        stream = audio_streams[0]
        for frame in container.decode(stream):
            for out_frame in resampler.resample(frame):
                arr = out_frame.to_ndarray()
                chunks.append(arr.reshape(-1).astype(np.float32, copy=True))
        for out_frame in resampler.resample(None):
            arr = out_frame.to_ndarray()
            chunks.append(arr.reshape(-1).astype(np.float32, copy=True))
    if not chunks:
        return np.zeros(0, dtype=np.float32)
    return np.concatenate(chunks)


def _decode_pcm_16k(pcm_b64: str, sample_rate: int = SAMPLE_RATE) -> np.ndarray:
    raw = base64.b64decode(pcm_b64)
    size = len(raw) // 2 * 2
    if size <= 0:
        return np.zeros(0, dtype=np.float32)
    samples = np.frombuffer(raw[:size], dtype="<i2").astype(np.float32) / 32768.0
    if sample_rate and int(sample_rate) != SAMPLE_RATE and len(samples) > 1:
        dst_len = max(1, int(round(len(samples) * SAMPLE_RATE / float(sample_rate))))
        x_old = np.linspace(0.0, 1.0, len(samples), endpoint=False)
        x_new = np.linspace(0.0, 1.0, dst_len, endpoint=False)
        samples = np.interp(x_new, x_old, samples).astype(np.float32)
    return samples


def _load_recognizer(language: str = "zh") -> sherpa_onnx.OfflineRecognizer:
    if not SV_MODEL.is_file() or not SV_TOKENS.is_file():
        raise FileNotFoundError(f"SenseVoice model files missing under {SV_DIR}")
    return sherpa_onnx.OfflineRecognizer.from_sense_voice(
        model=str(SV_MODEL),
        tokens=str(SV_TOKENS),
        num_threads=4,
        use_itn=True,
        language=language or "zh",
        debug=False,
    )


def _transcribe_samples(rec: sherpa_onnx.OfflineRecognizer, samples: np.ndarray) -> str:
    if samples.size < 800:  # < 50 ms
        return ""
    stream = rec.create_stream()
    stream.accept_waveform(SAMPLE_RATE, samples)
    rec.decode_stream(stream)
    text = (stream.result.text or "").strip()
    # Ignore pure punctuation / noise artifacts (e.g. bare "。")
    if not any(ch.isalnum() or "\u4e00" <= ch <= "\u9fff" for ch in text):
        return ""
    return _apply_hotwords(text)


def main() -> int:
    try:
        sys.stdin.reconfigure(encoding="utf-8", errors="replace")
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    try:
        rec = _load_recognizer("zh")
    except Exception as exc:
        _emit({"ready": False, "error": str(exc)})
        return 1

    _emit({"ready": True, "model": str(SV_MODEL)})

    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
        except ValueError as exc:
            _emit({"ok": False, "error": f"bad json: {exc}"})
            continue

        cmd = req.get("cmd")
        if cmd == "quit":
            _emit({"ok": True})
            return 0
        if cmd == "ping":
            _emit({"ok": True, "ready": True})
            continue
        try:
            if cmd == "transcribe_file":
                samples = _decode_file_16k(str(req.get("path") or ""))
                text = _transcribe_samples(rec, samples)
                _emit({"ok": True, "text": text})
            elif cmd == "transcribe_pcm":
                samples = _decode_pcm_16k(
                    str(req.get("pcm_b64") or ""),
                    int(req.get("sample_rate") or SAMPLE_RATE),
                )
                text = _transcribe_samples(rec, samples)
                _emit({"ok": True, "text": text})
            else:
                _emit({"ok": False, "error": f"unknown cmd: {cmd!r}"})
        except Exception as exc:
            sys.stderr.write(traceback.format_exc() + "\n")
            sys.stderr.flush()
            _emit({"ok": False, "error": str(exc)})
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
