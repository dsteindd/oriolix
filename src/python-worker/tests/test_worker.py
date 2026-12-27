import json
from dataclasses import replace

import numpy as np
import pytest
import soundfile
from PIL import Image

from worker.classification import best_predictions, classify, frame_starts
from worker.events import (
    ClassificationDoneIntegrationEvent,
    ClassificationRequestedIntegrationEvent,
    ClassifiedFrame,
    FileUploadedIntegrationEvent,
)
from worker.preprocessing import preprocess
from worker.rebuild import rebuild
from worker.settings import ClassificationSettings, Settings, SpectrogramSettings
from worker.spectrogram import MelSpectrogram, read_blocks, to_image

SAMPLE_RATE = 16000
SPECTROGRAM = SpectrogramSettings(n_fft=512, overlap_percent=75, n_mels=64, max_samples_per_block=5000)


def tone(frequency, seconds):
    return 0.5 * np.sin(2 * np.pi * frequency * np.arange(int(SAMPLE_RATE * seconds)) / SAMPLE_RATE).astype(np.float32)


@pytest.fixture
def settings(tmp_path):
    return replace(Settings(), audio_dir=tmp_path, network_dir=tmp_path, spectrogram=SPECTROGRAM)


def uploaded(name):
    return FileUploadedIntegrationEvent("id", name, "spec.png", "denoised.wav", "spec-denoised.png")


def test_events_use_the_names_of_the_web_application():
    event = FileUploadedIntegrationEvent.from_json(
        b'{"FileId":"1","FileName":"a","SpecFileName":"b","DenoiseFileName":"c","SpecDenoiseFileName":"d","Id":"x"}'
    )
    assert event == FileUploadedIntegrationEvent("1", "a", "b", "c", "d")

    done = ClassificationDoneIntegrationEvent("n", "f", [ClassifiedFrame("Song", 0.9, 0, 1.5)])
    assert json.loads(done.to_json()) == {
        "networkId": "n",
        "fileId": "f",
        "report": [{"label": "Song", "confidence": 0.9, "fromTime": 0, "toTime": 1.5}],
    }


@pytest.mark.parametrize("samples", [1, 100, 512, 513, 5000, 5001, 16000, 23457])
def test_reading_in_blocks_does_not_change_the_spectrogram(tmp_path, samples):
    audio = np.random.default_rng(1).normal(0, 0.1, samples).astype(np.float32)
    path = tmp_path / "a.wav"
    soundfile.write(path, audio, SAMPLE_RATE, subtype="FLOAT")
    mel = MelSpectrogram(SPECTROGRAM, SAMPLE_RATE)

    in_blocks = mel.of_blocks(read_blocks(path, SPECTROGRAM))
    at_once = mel.of_blocks(read_blocks(path, replace(SPECTROGRAM, max_samples_per_block=10**6)))

    assert in_blocks.shape[1] == max(1, round(samples / SPECTROGRAM.hop_length))
    np.testing.assert_allclose(in_blocks, at_once, rtol=1e-3, atol=1e-6)


@pytest.mark.parametrize("position", [0.02, 0.25, 0.5, 0.98])
def test_sounds_are_where_they_happen(tmp_path, position):
    audio = np.zeros(10 * SAMPLE_RATE + 77, dtype=np.float32)
    audio[int(position * len(audio))] = 1
    soundfile.write(tmp_path / "a.wav", audio, SAMPLE_RATE)

    mels = MelSpectrogram(SPECTROGRAM, SAMPLE_RATE).of_blocks(read_blocks(tmp_path / "a.wav", SPECTROGRAM))

    loudness = mels.sum(axis=0)
    center = (loudness * (np.arange(len(loudness)) + 0.5)).sum() / loudness.sum()
    assert center == pytest.approx(position * len(loudness), abs=0.5)


def test_high_tones_are_at_the_top():
    mel = MelSpectrogram(SPECTROGRAM, SAMPLE_RATE)
    low, high = (to_image(mel.of(tone(f, 1))).mean(axis=1).argmax() for f in (300, 6000))
    assert high < 32 < low


@pytest.mark.parametrize("suffix", ["wav", "flac", "mp3"])
def test_preprocessing(settings, tmp_path, suffix):
    stereo = np.stack([tone(1000, 2), tone(3000, 2)], axis=1)
    soundfile.write(tmp_path / f"a.{suffix}", stereo, SAMPLE_RATE)

    result = preprocess(uploaded(f"a.{suffix}"), settings)

    assert result.sample_rate == SAMPLE_RATE
    assert result.duration_seconds == pytest.approx(2, abs=0.15)
    with Image.open(tmp_path / "spec.png") as image:
        assert image.mode == "L"
        assert image.height == 64
        assert image.width == pytest.approx(2 * SAMPLE_RATE / 128, abs=20)
    assert not (tmp_path / "denoised.wav").exists()


@pytest.mark.parametrize("samples", [100, SAMPLE_RATE])
def test_short_and_silent_files(settings, tmp_path, samples):
    soundfile.write(tmp_path / "a.wav", np.zeros(samples), SAMPLE_RATE)
    preprocess(uploaded("a.wav"), settings)
    with Image.open(tmp_path / "spec.png") as image:
        assert image.getextrema() == (0, 0)


def test_existing_spectrograms_can_be_rebuilt(settings, tmp_path):
    for name in ("a.wav", "b.flac", "new.wav"):
        soundfile.write(tmp_path / name, tone(1000, 1), SAMPLE_RATE)
    (tmp_path / "broken.wav").write_bytes(b"no audio")
    for name in ("a", "b", "broken"):
        (tmp_path / f"{name}.png").write_bytes(b"old")

    assert rebuild(settings) == (2, 1)

    with Image.open(tmp_path / "a.png") as image:
        assert image.size == (SAMPLE_RATE // 128, 64)
    assert (tmp_path / "broken.png").read_bytes() == b"old"
    # The worker has not come to this one yet.
    assert not (tmp_path / "new.png").exists()


def test_denoising_can_be_enabled(settings, tmp_path):
    soundfile.write(tmp_path / "a.wav", tone(1000, 2), SAMPLE_RATE)
    preprocess(uploaded("a.wav"), replace(settings, denoise=True))
    assert soundfile.info(tmp_path / "denoised.wav").frames == 2 * SAMPLE_RATE
    assert (tmp_path / "spec-denoised.png").exists()


def test_frames_include_the_last_complete_one():
    assert frame_starts(10, 4, 2) == [0, 2, 4, 6]
    assert frame_starts(9.9, 4, 2) == [0, 2, 4]
    assert frame_starts(3, 4, 2) == []
    with pytest.raises(ValueError):
        frame_starts(10, 2, 2)


def test_only_confident_predictions_are_reported():
    settings = ClassificationSettings(top_k=2, threshold=0.3)
    assert best_predictions(np.array([0.4, 0.1, 0.9, 0.35]), settings) == [(2, 0.9), (0, 0.4)]


@pytest.mark.parametrize("policy, suffix", [("float32", "keras"), ("float32", "h5"), ("mixed_float16", "h5")])
def test_classification(settings, tmp_path, policy, suffix):
    keras = pytest.importorskip("keras")
    # Decides by comparing the brightness of the upper and the lower half of the spectrogram.
    keras.config.set_dtype_policy(policy)
    try:
        inputs = keras.Input((32, 48, 3))
        halves = keras.layers.Flatten()(keras.layers.AveragePooling2D((16, 48))(inputs))
        outputs = keras.layers.Dense(2, activation="softmax", dtype="float32", name="decision")(halves)
        model = keras.Model(inputs, outputs)
        weights = np.zeros((6, 2))
        weights[:3, 0] = weights[3:, 1] = 1
        model.get_layer("decision").set_weights([weights, np.zeros(2)])
        model.save(tmp_path / f"net.{suffix}")
    finally:
        keras.config.set_dtype_policy("float32")
    soundfile.write(tmp_path / "a.wav", np.concatenate([tone(6000, 4), tone(200, 4)]), SAMPLE_RATE)

    event = ClassificationRequestedIntegrationEvent("n", f"net.{suffix}", ["high", "low"], "f", "a.wav", 2, 0)
    small_batches = replace(settings, classification=ClassificationSettings(batch_size=3, top_k=1))
    result = classify(event, small_batches)

    assert [(f.label, f.from_time, f.to_time) for f in result.report] == [
        ("high", 0, 2),
        ("high", 2, 4),
        ("low", 4, 6),
        ("low", 6, 8),
    ]

    with pytest.raises(ValueError, match="2 outputs, but 1 labels"):
        classify(replace(event, labels=["high"]), settings)
