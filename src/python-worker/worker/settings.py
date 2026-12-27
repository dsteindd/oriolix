"""Settings, read from environment variables."""
import os
from dataclasses import dataclass, field
from pathlib import Path


def _text(name: str, default: str):
    return field(default_factory=lambda: os.environ.get(name, default))


def _path(name: str, default: str):
    return field(default_factory=lambda: Path(os.environ.get(name, default)))


def _int(name: str, default: int):
    return field(default_factory=lambda: int(os.environ.get(name, default)))


def _float(name: str, default: float):
    return field(default_factory=lambda: float(os.environ.get(name, default)))


def _bool(name: str, default: bool):
    return field(default_factory=lambda: os.environ.get(name, str(default)).lower() in ("1", "true", "yes"))


@dataclass(frozen=True)
class SpectrogramSettings:
    """Networks see frames through these settings, so they must match the ones used for training."""

    n_fft: int = _int("N_FFT", 2048)
    overlap_percent: float = _float("SPEC_OVERLAP", 75)
    n_mels: int = _int("N_MELS", 256)
    # Limits the memory used per step. It does not change the result.
    max_samples_per_block: int = _int("MAX_SAMPLES_PER_BLOCK", 2**21)

    @property
    def hop_length(self) -> int:
        return int(self.n_fft * (100 - self.overlap_percent) / 100)


@dataclass(frozen=True)
class ClassificationSettings:
    batch_size: int = _int("PREDICTION_BATCH_SIZE", 32)
    top_k: int = _int("TOP_K", 3)
    threshold: float = _float("PRED_THRESHOLD", 0.5)


@dataclass(frozen=True)
class RabbitMqSettings:
    host: str = _text("RABBITMQ_HOST", "localhost")
    port: int = _int("RABBITMQ_PORT", 5672)
    user: str = _text("RABBITMQ_USER", "guest")
    password: str = _text("RABBITMQ_PWD", "guest")
    exchange: str = _text("BROKER_NAME", "annotation-event-bus")
    queue: str = _text("SUBSCRIPTION_QUEUE_NAME", "python-worker")


@dataclass(frozen=True)
class Settings:
    # The web application sends absolute paths. Relative ones are resolved against these directories.
    audio_dir: Path = _path("AUDIO_BASE_DIR", "uploads")
    network_dir: Path = _path("NETWORK_BASE_DIR", "uploads/networks")
    denoise: bool = _bool("DENOISE", False)
    spectrogram: SpectrogramSettings = field(default_factory=SpectrogramSettings)
    classification: ClassificationSettings = field(default_factory=ClassificationSettings)
    rabbitmq: RabbitMqSettings = field(default_factory=RabbitMqSettings)
