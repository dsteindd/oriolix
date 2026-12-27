"""Prepares uploaded files: spectrogram, duration and sample rate."""
from pathlib import Path

import soundfile

from worker.events import FilePreprocessedIntegrationEvent, FileUploadedIntegrationEvent
from worker.settings import Settings
from worker.spectrogram import save_spectrogram


def preprocess(event: FileUploadedIntegrationEvent, settings: Settings) -> FilePreprocessedIntegrationEvent:
    audio_path = settings.audio_dir / event.file_name
    save_spectrogram(audio_path, settings.audio_dir / event.spec_file_name, settings.spectrogram)

    if settings.denoise:
        denoised_path = settings.audio_dir / event.denoise_file_name
        _denoise(audio_path, denoised_path)
        save_spectrogram(denoised_path, settings.audio_dir / event.spec_denoise_file_name, settings.spectrogram)

    info = soundfile.info(audio_path)
    return FilePreprocessedIntegrationEvent(event.file_id, info.duration, info.samplerate)


def _denoise(audio_path: Path, denoised_path: Path) -> None:
    import noisereduce  # Slow to import and rarely needed

    samples, sample_rate = soundfile.read(audio_path, dtype="float32", always_2d=True)
    soundfile.write(denoised_path, noisereduce.reduce_noise(y=samples.mean(axis=1), sr=sample_rate), sample_rate)
