"""Classifies the frames of an audio file with an uploaded Keras network."""
import logging
from typing import Iterator

import librosa
import numpy as np
import soundfile
from PIL import Image

from worker.events import (
    ClassificationDoneIntegrationEvent,
    ClassificationRequestedIntegrationEvent,
    ClassifiedFrame,
)
from worker.settings import ClassificationSettings, Settings
from worker.spectrogram import MelSpectrogram, to_image

logger = logging.getLogger(__name__)


def classify(event: ClassificationRequestedIntegrationEvent, settings: Settings) -> ClassificationDoneIntegrationEvent:
    import keras  # Takes seconds and hundreds of megabytes, which uploads do not need

    audio_path = settings.audio_dir / event.audio_file_name
    info = soundfile.info(audio_path)
    starts = frame_starts(info.duration, event.frame_duration, event.frame_overlap)
    report: list[ClassifiedFrame] = []

    try:
        model = keras.models.load_model(settings.network_dir / event.network_file_name, compile=False)
        _, height, width, channels = model.input_shape
        if model.output_shape[-1] != len(event.labels):
            raise ValueError(
                f"The network has {model.output_shape[-1]} outputs, but {len(event.labels)} labels are configured"
            )

        mel = MelSpectrogram(settings.spectrogram, info.samplerate)
        batch_size = settings.classification.batch_size
        with soundfile.SoundFile(audio_path) as file:
            for first in range(0, len(starts), batch_size):
                batch_starts = starts[first : first + batch_size]
                images = [
                    _network_input(mel, samples, width, height, channels)
                    for samples in _read_frames(file, batch_starts, event.frame_duration)
                ]
                predictions = np.asarray(model.predict_on_batch(np.stack(images)))
                for start, prediction in zip(batch_starts, predictions):
                    report += [
                        ClassifiedFrame(event.labels[index], confidence, start, start + event.frame_duration)
                        for index, confidence in best_predictions(prediction, settings.classification)
                    ]
                logger.info("Classified %d of %d frames", first + len(batch_starts), len(starts))
    finally:
        keras.backend.clear_session()

    return ClassificationDoneIntegrationEvent(event.network_id, event.audio_file_id, report)


def frame_starts(duration: float, frame_duration: float, frame_overlap: float) -> list[float]:
    """Start times of all frames that fit completely into the file."""
    step = frame_duration - frame_overlap
    if step <= 0:
        raise ValueError("The overlap has to be shorter than the frame")
    if duration < frame_duration:
        return []
    return [i * step for i in range(int((duration - frame_duration) // step) + 1)]


def best_predictions(prediction: np.ndarray, settings: ClassificationSettings) -> list[tuple[int, float]]:
    best = np.argsort(prediction)[::-1][: settings.top_k]
    return [(int(i), float(prediction[i])) for i in best if prediction[i] >= settings.threshold]


def _read_frames(file: soundfile.SoundFile, starts: list[float], duration: float) -> Iterator[np.ndarray]:
    for start in starts:
        file.seek(int(start * file.samplerate))
        yield librosa.to_mono(file.read(int(duration * file.samplerate), dtype="float32", always_2d=True).T)


def _network_input(mel: MelSpectrogram, samples: np.ndarray, width: int, height: int, channels: int) -> np.ndarray:
    image = Image.fromarray(np.ascontiguousarray(to_image(mel.of(samples)))).resize((width, height))
    return np.repeat(np.asarray(image, dtype=np.float32)[:, :, np.newaxis], channels, axis=2)
