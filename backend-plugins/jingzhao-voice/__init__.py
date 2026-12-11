# -*- coding: utf-8 -*-
"""Hermes voice plugin: Jingzhao MiniMax 2.8 Turbo (streaming PCM TTS) + local SenseVoice int8 STT.

Registers:
  - TTSProvider ``jingzhao-minimax`` (streams_pcm=True, 32 kHz mono s16le PCM via api.minimaxi.com)
  - TranscriptionProvider ``sensevoice`` (resident CPU worker via isolated venv, supports file + live streaming)
"""

from __future__ import annotations

import atexit
import base64
import ctypes
import json
import logging
import os
import re
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Iterator, Optional

from agent.transcription_provider import TranscriptionProvider, TranscriptionStreamSession
from agent.tts_provider import DEFAULT_OUTPUT_FORMAT, TTSProvider, resolve_output_format

logger = logging.getLogger("hermes.plugins.jingzhao_voice")

PLUGIN_DIR = Path(__file__).resolve().parent
WORKER_SCRIPT = PLUGIN_DIR / "sensevoice_worker.py"
VOICE_ROOT = Path(os.environ.get("VIZOR_VOICE_ROOT") or (Path.home() / ".vizor-voice"))
VOICE_VENV_PYTHON = (
    VOICE_ROOT / "venv" / "Scripts" / "python.exe"
    if os.name == "nt"
    else VOICE_ROOT / "venv" / "bin" / "python"
)
VOICE_SETTINGS_FILE = VOICE_ROOT / "realtime-settings.json"
VOICE_MINIMAX_DPAPI = VOICE_ROOT / "minimax-key.dpapi"
SENSEVOICE_MODEL = Path(
    os.environ.get("SENSEVOICE_MODEL_DIR")
    or (VOICE_ROOT / "models" / "sensevoice" / "sensevoice-onnx")
) / "model.int8.onnx"

MINIMAX_CN_ENDPOINT = "https://api.minimaxi.com/v1/t2a_v2"
DEFAULT_MINIMAX_MODEL = "speech-2.8-turbo"
DEFAULT_MINIMAX_VOICE = "male-qn-jingying"
MINIMAX_PCM_SAMPLE_RATE = 32000

_CODE_FENCE_RE = re.compile(r"```[\s\S]*?(?:```|$)")
_MD_LINK_RE = re.compile(r"\[([^\]]+)\]\([^)]+\)")
_URL_RE = re.compile(r"https?://\S+", re.I)
_WIN_PATH_RE = re.compile(r"[A-Za-z]:\\[^\s，。！？；：、\"'()（）]+")
_LIST_NUM_RE = re.compile(r"(?:^|\n)\s*(\d+)\.\s+")
_MD_SYMBOL_RE = re.compile(r"[`*_~>#|]+")
_MULTI_SPACE_RE = re.compile(r"\s+")


def _polish_for_speech(text: str) -> str:
    """Clean markdown, raw paths, and numbered list markers so MiniMax speaks
    with natural Chinese cadence instead of reading '一点' or file paths aloud."""
    s = (text or "").strip()
    if not s:
        return ""
    s = _CODE_FENCE_RE.sub("", s)
    s = _MD_LINK_RE.sub(r"\1", s)
    s = _URL_RE.sub("", s)
    s = _WIN_PATH_RE.sub("", s)
    # Turn '1. ' list prefixes into '1、' so MiniMax never reads '1.' as '一点'
    s = _LIST_NUM_RE.sub(lambda m: f"，{m.group(1)}、", s)
    s = _MD_SYMBOL_RE.sub(" ", s)
    s = re.sub(r"[—–]{2,}", "，", s)
    s = _MULTI_SPACE_RE.sub(" ", s).strip(" ，,")
    return s


# ---------------------------------------------------------------------------
# Optional Windows DPAPI credential reader (fallback when env key is absent)
# ---------------------------------------------------------------------------
_key_lock = threading.Lock()
_cached_dpapi_key: Optional[str] = None
_cached_dpapi_mtime: float = -1.0


def _dpapi_unprotect(blob_bytes: bytes) -> str:
    if os.name != "nt":
        raise RuntimeError("DPAPI credential decryption is only available on Windows")
    from ctypes import wintypes

    class _DataBlob(ctypes.Structure):
        _fields_ = [("size", wintypes.DWORD), ("data", ctypes.POINTER(ctypes.c_ubyte))]

    buf = ctypes.create_string_buffer(blob_bytes)
    src = _DataBlob(len(blob_bytes), ctypes.cast(buf, ctypes.POINTER(ctypes.c_ubyte)))
    dst = _DataBlob()
    ok = ctypes.windll.crypt32.CryptUnprotectData(
        ctypes.byref(src), None, None, None, None, 1, ctypes.byref(dst)
    )
    if not ok:
        raise RuntimeError("Failed to decrypt MiniMax DPAPI credential for current Windows user")
    try:
        return ctypes.string_at(dst.data, dst.size).decode("utf-8").strip()
    finally:
        ctypes.windll.kernel32.LocalFree(ctypes.cast(dst.data, ctypes.c_void_p))


def _load_minimax_api_key() -> str:
    # 1. Explicit env / Hermes .env override
    for env_name in ("MINIMAX_CN_API_KEY", "MINIMAX_API_KEY"):
        val = (os.environ.get(env_name) or "").strip()
        if val:
            return val
    try:
        from hermes_cli.config import get_env_value

        for env_name in ("MINIMAX_CN_API_KEY", "MINIMAX_API_KEY"):
            val = (get_env_value(env_name) or "").strip()
            if val:
                return val
    except Exception:
        pass

    # 2. Optional local Windows DPAPI credential file
    if os.name != "nt" or not VOICE_MINIMAX_DPAPI.is_file():
        return ""
    global _cached_dpapi_key, _cached_dpapi_mtime
    with _key_lock:
        try:
            mtime = VOICE_MINIMAX_DPAPI.stat().st_mtime
            if _cached_dpapi_key and mtime == _cached_dpapi_mtime:
                return _cached_dpapi_key
            key = _dpapi_unprotect(VOICE_MINIMAX_DPAPI.read_bytes())
            _cached_dpapi_key = key
            _cached_dpapi_mtime = mtime
            return key
        except Exception as exc:
            logger.warning("Could not read MiniMax DPAPI key: %s", exc)
            return ""


def _read_voice_defaults() -> dict[str, Any]:
    try:
        return json.loads(VOICE_SETTINGS_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _load_tts_section() -> dict[str, Any]:
    try:
        from hermes_cli.config import load_config

        tts = load_config().get("tts") or {}
        if not isinstance(tts, dict):
            return {}
        for key in ("jingzhao-minimax", "jingzhao_minimax"):
            sub = tts.get(key)
            if isinstance(sub, dict):
                return sub
        return {}
    except Exception:
        return {}


# ---------------------------------------------------------------------------
# TTSProvider: Jingzhao MiniMax 2.8 Turbo (true streaming 32 kHz PCM)
# ---------------------------------------------------------------------------
class JingzhaoMiniMaxTTS(TTSProvider):
    streams_pcm: bool = True
    stream_sample_rate: Optional[int] = MINIMAX_PCM_SAMPLE_RATE

    def __init__(self) -> None:
        self._sess_lock = threading.Lock()
        self._shared_session = None

    def _session(self):
        if self._shared_session is not None:
            return self._shared_session
        with self._sess_lock:
            if self._shared_session is None:
                import requests
                from requests.adapters import HTTPAdapter

                sess = requests.Session()
                # MiniMax CN direct connection (bypass VPN/proxy) with shared thread-safe keep-alive pool.
                sess.trust_env = False
                adapter = HTTPAdapter(pool_connections=4, pool_maxsize=8)
                sess.mount("https://", adapter)
                sess.mount("http://", adapter)
                self._shared_session = sess
            return self._shared_session

    def warm(self) -> None:
        """Pre-warm TCP/TLS connection to api.minimaxi.com so the first spoken sentence
        doesn't pay ~2s cold TLS handshake latency."""
        def _prewarm() -> None:
            try:
                self._session().head("https://api.minimaxi.com/", timeout=5)
            except Exception:
                pass
        threading.Thread(target=_prewarm, daemon=True, name="minimax-tls-warm").start()

    @property
    def name(self) -> str:
        return "jingzhao-minimax"

    @property
    def display_name(self) -> str:
        return "景兆 · MiniMax 2.8 Turbo (流式)"

    @property
    def voice_compatible(self) -> bool:
        return True

    def is_available(self) -> bool:
        if (os.environ.get("MINIMAX_CN_API_KEY") or os.environ.get("MINIMAX_API_KEY") or "").strip():
            return True
        if os.name == "nt" and VOICE_MINIMAX_DPAPI.is_file():
            return True
        try:
            from hermes_cli.config import get_env_value

            return bool((get_env_value("MINIMAX_CN_API_KEY") or get_env_value("MINIMAX_API_KEY") or "").strip())
        except Exception:
            return False

    def list_models(self) -> list[dict[str, Any]]:
        return [
            {"id": "speech-2.8-turbo", "display": "MiniMax Speech 2.8 Turbo (低延迟流式)"},
            {"id": "speech-02-turbo", "display": "MiniMax Speech 02 Turbo"},
            {"id": "speech-02-hd", "display": "MiniMax Speech 02 HD"},
        ]

    def list_voices(self) -> list[dict[str, Any]]:
        return [
            {"id": "male-qn-jingying", "display": "精英青年音色 (景兆)", "language": "zh-CN", "gender": "male"},
            {"id": "male-qn-qingse", "display": "青涩青年音色", "language": "zh-CN", "gender": "male"},
            {"id": "female-shaonv", "display": "少女音色", "language": "zh-CN", "gender": "female"},
            {"id": "female-yujie", "display": "御姐音色", "language": "zh-CN", "gender": "female"},
        ]

    def _resolve_params(
        self, voice: Optional[str], model: Optional[str], speed: Optional[float]
    ) -> tuple[str, str, float, int, float, str]:
        sec = _load_tts_section()
        dsh = _read_voice_defaults()

        resolved_model = str(model or sec.get("model") or DEFAULT_MINIMAX_MODEL).strip()
        resolved_voice = str(voice or sec.get("voice_id") or sec.get("voice") or DEFAULT_MINIMAX_VOICE).strip()

        if speed is not None:
            resolved_speed = float(speed)
        elif sec.get("speed") is not None:
            resolved_speed = float(sec["speed"])
        elif dsh.get("rate") is not None:
            resolved_speed = 1.0 + float(dsh["rate"]) / 100.0
        else:
            resolved_speed = 1.12
        resolved_speed = max(0.5, min(2.0, resolved_speed))

        raw_pitch = sec.get("pitch", dsh.get("pitch", 0))
        resolved_pitch = max(-12, min(12, int(raw_pitch)))
        resolved_vol = max(0.1, min(2.0, float(sec.get("vol", 1.0))))
        endpoint = str(sec.get("base_url") or MINIMAX_CN_ENDPOINT).strip()
        return resolved_model, resolved_voice, resolved_speed, resolved_pitch, resolved_vol, endpoint

    def _direct_opener(self) -> urllib.request.OpenerDirector:
        # MiniMax CN direct connection (do not route through VPN/proxy).
        return urllib.request.build_opener(urllib.request.ProxyHandler({}))

    def stream(
        self,
        text: str,
        *,
        voice: Optional[str] = None,
        model: Optional[str] = None,
        speed: Optional[float] = None,
        format: str = "pcm",
        **extra: Any,
    ) -> Iterator[bytes]:
        clean = _polish_for_speech(text)
        if not clean:
            return
        api_key = _load_minimax_api_key()
        if not api_key:
            raise RuntimeError("MiniMax API key not found (set MINIMAX_CN_API_KEY or MINIMAX_API_KEY)")

        mm_model, voice_id, mm_speed, mm_pitch, mm_vol, endpoint = self._resolve_params(voice, model, speed)
        body = {
            "model": mm_model,
            "text": clean,
            "stream": True,
            "voice_setting": {
                "voice_id": voice_id,
                "speed": round(mm_speed, 2),
                "pitch": mm_pitch,
                "vol": mm_vol,
            },
            "audio_setting": {
                "sample_rate": MINIMAX_PCM_SAMPLE_RATE,
                "format": "pcm",
                "channel": 1,
            },
        }
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Connection": "keep-alive",
        }
        tail = b""
        with self._session().post(endpoint, json=body, headers=headers, stream=True, timeout=20) as resp:
            resp.raise_for_status()
            for raw_line in resp.iter_lines(chunk_size=1024, decode_unicode=True):
                if not raw_line:
                    continue
                line = raw_line.strip()
                if not line.startswith("data:"):
                    continue
                payload = line[5:].strip()
                if not payload or payload == "[DONE]":
                    break
                msg = json.loads(payload)
                base = msg.get("base_resp") or {}
                if base.get("status_code", 0):
                    raise RuntimeError(
                        f"MiniMax streaming TTS error {base.get('status_code')}: {base.get('status_msg', '')}"
                    )
                data = msg.get("data") or {}
                if data.get("status") == 2:
                    continue
                hex_audio = data.get("audio") or ""
                if not hex_audio:
                    continue
                chunk = tail + bytes.fromhex(hex_audio)
                even_len = len(chunk) // 2 * 2
                tail = chunk[even_len:]
                if even_len > 0:
                    yield chunk[:even_len]

    def synthesize(
        self,
        text: str,
        output_path: str,
        *,
        voice: Optional[str] = None,
        model: Optional[str] = None,
        speed: Optional[float] = None,
        format: str = DEFAULT_OUTPUT_FORMAT,
        **extra: Any,
    ) -> str:
        clean = _polish_for_speech(text)
        if not clean:
            raise ValueError("Cannot synthesize empty text")
        api_key = _load_minimax_api_key()
        if not api_key:
            raise RuntimeError("MiniMax API key not found (set MINIMAX_CN_API_KEY or MINIMAX_API_KEY)")

        mm_model, voice_id, mm_speed, mm_pitch, mm_vol, endpoint = self._resolve_params(voice, model, speed)
        req_fmt = resolve_output_format(format)
        mm_fmt = req_fmt if req_fmt in ("mp3", "wav", "flac") else "mp3"
        out_path = str(output_path)
        if mm_fmt != req_fmt and not out_path.lower().endswith(f".{mm_fmt}"):
            out_path = str(Path(out_path).with_suffix(f".{mm_fmt}"))

        body = {
            "model": mm_model,
            "text": clean,
            "stream": False,
            "voice_setting": {
                "voice_id": voice_id,
                "speed": round(mm_speed, 2),
                "pitch": mm_pitch,
                "vol": mm_vol,
            },
            "audio_setting": {
                "sample_rate": MINIMAX_PCM_SAMPLE_RATE,
                "bitrate": 128000,
                "format": mm_fmt,
                "channel": 1,
            },
        }
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Connection": "keep-alive",
        }
        resp = self._session().post(endpoint, json=body, headers=headers, timeout=30)
        resp.raise_for_status()
        result = resp.json()
        base = result.get("base_resp") or {}
        if base.get("status_code", 0):
            raise RuntimeError(
                f"MiniMax TTS error {base.get('status_code')}: {base.get('status_msg', '')}"
            )
        hex_audio = (result.get("data") or {}).get("audio") or ""
        if not hex_audio:
            raise RuntimeError("MiniMax TTS returned empty audio")
        Path(out_path).parent.mkdir(parents=True, exist_ok=True)
        Path(out_path).write_bytes(bytes.fromhex(hex_audio))
        return out_path


# ---------------------------------------------------------------------------
# Resident SenseVoice worker client
# ---------------------------------------------------------------------------
class _SenseVoiceWorker:
    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._proc: Optional[subprocess.Popen] = None
        self._stderr_tail: list[str] = []

    def _drain_stderr(self, proc: subprocess.Popen) -> None:
        assert proc.stderr is not None
        for line in proc.stderr:
            msg = line.strip()
            if msg:
                self._stderr_tail.append(msg)
                if len(self._stderr_tail) > 12:
                    self._stderr_tail = self._stderr_tail[-12:]
                logger.debug("[sensevoice-worker] %s", msg)

    def _start_locked(self) -> subprocess.Popen:
        if self._proc is not None and self._proc.poll() is None:
            return self._proc
        worker_py = VOICE_VENV_PYTHON if VOICE_VENV_PYTHON.is_file() else Path(sys.executable)
        if not worker_py.is_file():
            raise RuntimeError(f"SenseVoice worker python not found: {worker_py}")
        if not WORKER_SCRIPT.is_file():
            raise RuntimeError(f"sensevoice worker script missing: {WORKER_SCRIPT}")

        creationflags = 0x08000000 if os.name == "nt" else 0  # CREATE_NO_WINDOW
        # Strip Hermes's Python env vars so the isolated worker venv never mixes stdlib versions.
        env = {
            k: v
            for k, v in os.environ.items()
            if not k.upper().startswith("PYTHON")
            and k.upper() not in ("VIRTUAL_ENV", "CONDA_PREFIX", "CONDA_DEFAULT_ENV", "UV_PYTHON")
        }
        env["VIZOR_VOICE_ROOT"] = str(VOICE_ROOT)
        self._stderr_tail = []
        proc = subprocess.Popen(
            [str(worker_py), "-E", "-X", "utf8", "-u", str(WORKER_SCRIPT)],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            bufsize=1,
            creationflags=creationflags,
            env=env,
        )
        threading.Thread(target=self._drain_stderr, args=(proc,), daemon=True, name="sensevoice-stderr").start()
        assert proc.stdout is not None
        banner = proc.stdout.readline()
        if not banner:
            try:
                proc.wait(timeout=2)
            except Exception:
                pass
            code = proc.poll()
            tail = " | ".join(self._stderr_tail[-4:])
            self._kill_proc(proc)
            raise RuntimeError(f"sensevoice worker exited before ready (code={code}){': ' + tail if tail else ''}")
        info = json.loads(banner)
        if not info.get("ready"):
            self._kill_proc(proc)
            raise RuntimeError(info.get("error") or "sensevoice worker failed to initialize")
        self._proc = proc
        logger.info("SenseVoice resident worker ready (pid=%s)", proc.pid)
        return proc

    @staticmethod
    def _kill_proc(proc: Optional[subprocess.Popen]) -> None:
        if proc is None:
            return
        try:
            if proc.stdin:
                proc.stdin.close()
        except Exception:
            pass
        try:
            proc.terminate()
            proc.wait(timeout=2)
        except Exception:
            try:
                proc.kill()
            except Exception:
                pass

    def close(self) -> None:
        with self._lock:
            self._kill_proc(self._proc)
            self._proc = None

    def request(self, payload: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            for attempt in range(2):
                proc = self._start_locked()
                assert proc.stdin is not None and proc.stdout is not None
                try:
                    proc.stdin.write(json.dumps(payload, ensure_ascii=False) + "\n")
                    proc.stdin.flush()
                    reply_line = proc.stdout.readline()
                    if not reply_line:
                        raise EOFError("sensevoice worker closed stdout unexpectedly")
                    return json.loads(reply_line)
                except Exception as exc:
                    self._kill_proc(self._proc)
                    self._proc = None
                    if attempt == 1:
                        raise RuntimeError(f"sensevoice worker failed: {exc}") from exc
            raise RuntimeError("sensevoice worker failed")


_WORKER = _SenseVoiceWorker()
atexit.register(_WORKER.close)


# ---------------------------------------------------------------------------
# TranscriptionProvider: Local SenseVoice int8 (file + live streaming)
# ---------------------------------------------------------------------------
class _SenseVoiceStreamSession(TranscriptionStreamSession):
    def __init__(self, worker: _SenseVoiceWorker, provider_name: str) -> None:
        self._worker = worker
        self._provider = provider_name
        self._buf = bytearray()
        self._partial = ""
        self._last_partial_bytes = 0
        self._last_partial_at = 0.0

    def push_audio(self, chunk: bytes) -> None:
        if not chunk:
            return
        self._buf.extend(chunk)
        # Emit periodic live captions (~every 1.1s of speech, >= 0.55s total).
        now = time.monotonic()
        total_bytes = len(self._buf)
        if (
            total_bytes >= 17600  # 0.55 s @ 16 kHz s16le
            and total_bytes - self._last_partial_bytes >= 16000  # +0.5 s new audio
            and now - self._last_partial_at >= 1.0
        ):
            self._last_partial_bytes = total_bytes
            self._last_partial_at = now
            try:
                b64 = base64.b64encode(bytes(self._buf)).decode("ascii")
                res = self._worker.request({"cmd": "transcribe_pcm", "pcm_b64": b64, "sample_rate": 16000})
                if res.get("ok") and res.get("text"):
                    self._partial = str(res["text"]).strip()
            except Exception as exc:
                logger.debug("SenseVoice partial decode failed: %s", exc)

    def partial_transcript(self) -> str:
        return self._partial

    def finalize(self) -> dict[str, Any]:
        if len(self._buf) < 6400:  # < 0.2 s
            return {"success": True, "transcript": "", "provider": self._provider}
        try:
            b64 = base64.b64encode(bytes(self._buf)).decode("ascii")
            res = self._worker.request({"cmd": "transcribe_pcm", "pcm_b64": b64, "sample_rate": 16000})
            if not res.get("ok"):
                return {
                    "success": False,
                    "transcript": "",
                    "provider": self._provider,
                    "error": str(res.get("error") or "SenseVoice transcription failed"),
                }
            return {
                "success": True,
                "transcript": str(res.get("text") or "").strip(),
                "provider": self._provider,
            }
        except Exception as exc:
            return {
                "success": False,
                "transcript": "",
                "provider": self._provider,
                "error": str(exc),
            }


class SenseVoiceSTT(TranscriptionProvider):
    @property
    def name(self) -> str:
        return "sensevoice"

    @property
    def display_name(self) -> str:
        return "本地 SenseVoice int8 (CPU)"

    def is_available(self) -> bool:
        has_py = VOICE_VENV_PYTHON.is_file() or Path(sys.executable).is_file()
        return has_py and SENSEVOICE_MODEL.is_file() and WORKER_SCRIPT.is_file()

    def list_models(self) -> list[dict[str, Any]]:
        return [{"id": "sensevoice-int8", "display": "SenseVoice Small int8 (CPU · 82x)"}]

    @property
    def streaming_capable(self) -> bool:
        return self.is_available()

    def open_stream_session(
        self, *, language: Optional[str] = None, prompt: Optional[str] = None
    ) -> TranscriptionStreamSession:
        return _SenseVoiceStreamSession(_WORKER, self.name)

    def transcribe(
        self,
        file_path: str,
        *,
        model: Optional[str] = None,
        language: Optional[str] = None,
        **extra: Any,
    ) -> dict[str, Any]:
        try:
            res = _WORKER.request({"cmd": "transcribe_file", "path": str(Path(file_path).resolve())})
            if not res.get("ok"):
                return {
                    "success": False,
                    "transcript": "",
                    "provider": self.name,
                    "error": str(res.get("error") or "SenseVoice transcription failed"),
                }
            return {
                "success": True,
                "transcript": str(res.get("text") or "").strip(),
                "provider": self.name,
            }
        except Exception as exc:
            return {
                "success": False,
                "transcript": "",
                "provider": self.name,
                "error": str(exc),
            }


def _enable_cjk_streaming_sentence_boundaries() -> None:
    """Extend SentenceChunker's sentence regex to cut on Chinese punctuation (。！？；)
    using a strictly non-empty match so SentenceChunker's `start = m.end()` always
    advances and can NEVER spin on short Chinese fragments (< min_len)."""
    try:
        import re
        from tools import tts_streaming

        pat = getattr(tts_streaming, "SENTENCE_BOUNDARY_RE", None)
        if pat is not None and "[。！？；]+" not in pat.pattern:
            tts_streaming.SENTENCE_BOUNDARY_RE = re.compile(
                r"[。！？；]+\s*|(?<=[.!?])(?:\s|\n)|(?:\n\n)"
            )
    except Exception as exc:
        logger.debug("Could not extend CJK sentence boundary regex: %s", exc)


def register(ctx: Any) -> None:
    _enable_cjk_streaming_sentence_boundaries()
    ctx.register_tts_provider(JingzhaoMiniMaxTTS())
    ctx.register_transcription_provider(SenseVoiceSTT())
