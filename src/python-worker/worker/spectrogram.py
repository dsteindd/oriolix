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
        """The blocks have to overlap by n_fft - hop_length samples."""
        n_fft = self._settings.n_fft
        mels = []
        for block in blocks:
            if len(block) < n_fft:
                if mels:
                    break  # The rest does not fill another window.
                block = np.pad(block, (0, n_fft - len(block)))
            mels.append(self.of(block, center=False))

        if not mels:
            raise ValueError("The audio file is empty")
        return np.concatenate(mels, axis=1)


def to_image(mels: np.ndarray) -> np.ndarray:
    """Scales to 0..255, relative to the loudest point. Low frequencies are at the bottom."""
    decibels = librosa.power_to_db(mels, ref=np.max)
    lowest, highest = decibels.min(), decibels.max()
    if highest == lowest:
        return np.zeros(decibels.shape, dtype=np.uint8)  # Silence

    return ((decibels - lowest) / (highest - lowest) * 255).astype(np.uint8)[::-1]


def read_blocks(path: Path, settings: SpectrogramSettings) -> Iterable[np.ndarray]:
    """Reads the file piece by piece, so long recordings do not have to fit into memory."""
    overlap = settings.n_fft - settings.hop_length
    windows = max(1, (settings.max_samples_per_block - settings.n_fft) // settings.hop_length + 1)
    block_size = settings.n_fft + (windows - 1) * settings.hop_length

    with soundfile.SoundFile(path) as file:
        for block in file.blocks(blocksize=block_size, overlap=overlap, dtype="float32", always_2d=True):
            yield block.mean(axis=1)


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
