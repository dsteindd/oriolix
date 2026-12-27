"""Mel spectrograms as 8-bit images."""
import os
from pathlib import Path
from typing import Iterable

import librosa
import numpy as np
import soundfile
from PIL import Image

from worker.settings import SpectrogramSettings


class MelSpectrogram:
    """Calculates mel spectrograms for one sample rate. The filter bank is built once."""

    def __init__(self, settings: SpectrogramSettings, sample_rate: int):
        self._settings = settings
        self._filters = librosa.filters.mel(
            sr=sample_rate, n_fft=settings.n_fft, n_mels=settings.n_mels, htk=True
        )

    def of(self, samples: np.ndarray, center: bool = True) -> np.ndarray:
        spectrum = librosa.stft(
            samples, n_fft=self._settings.n_fft, hop_length=self._settings.hop_length, center=center
        )
        return self._filters @ (spectrum.real**2 + spectrum.imag**2)

    def of_blocks(self, blocks: Iterable[np.ndarray]) -> np.ndarray:
        return np.concatenate([self.of(block, center=False) for block in blocks], axis=1)


def to_image(mels: np.ndarray) -> np.ndarray:
    """Scales to 0..255, relative to the loudest point. Low frequencies are at the bottom."""
    decibels = librosa.power_to_db(mels, ref=np.max)
    lowest, highest = decibels.min(), decibels.max()
    if highest == lowest:
        return np.zeros(decibels.shape, dtype=np.uint8)  # Silence

    return ((decibels - lowest) / (highest - lowest) * 255).astype(np.uint8)[::-1]


def read_blocks(path: Path, settings: SpectrogramSettings) -> Iterable[np.ndarray]:
    """
    Reads the file piece by piece, so long recordings do not have to fit into memory. The blocks overlap in such a way
    that their columns continue each other.

    The columns divide the duration of the file evenly, and each one shows the sound around its middle. For this,
    silence is added at both ends.
    """
    n_fft, hop_length = settings.n_fft, settings.hop_length
    columns_per_block = max(1, (settings.max_samples_per_block - n_fft) // hop_length + 1)

    with soundfile.SoundFile(path) as file:
        if file.frames == 0:
            raise ValueError("The audio file is empty")

        width = max(1, round(file.frames / hop_length))
        block = np.zeros((n_fft - hop_length) // 2, dtype=np.float32)
        for first in range(0, width, columns_per_block):
            columns = min(columns_per_block, width - first)
            length = n_fft + (columns - 1) * hop_length
            samples = file.read(length - len(block), dtype="float32", always_2d=True).mean(axis=1)
            block = np.concatenate([block, samples])
            yield np.pad(block, (0, length - len(block)))
            block = block[columns * hop_length :]


def save_spectrogram(audio_path: Path, image_path: Path, settings: SpectrogramSettings) -> None:
    sample_rate = soundfile.info(audio_path).samplerate
    mels = MelSpectrogram(settings, sample_rate).of_blocks(read_blocks(audio_path, settings))

    # The web application must never see a half-written image.
    temporary_path = image_path.with_name(f".{image_path.name}.tmp")
    try:
        Image.fromarray(to_image(mels)).save(temporary_path, "PNG")
        os.replace(temporary_path, image_path)
    finally:
        temporary_path.unlink(missing_ok=True)
