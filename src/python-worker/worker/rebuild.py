"""
Calculates the spectrograms of all recordings again, for example after a change of their settings:

    python -m worker.rebuild
"""
import logging

from worker.settings import Settings
from worker.spectrogram import save_spectrogram

logger = logging.getLogger(__name__)


def rebuild(settings: Settings) -> tuple[int, int]:
    """Returns how many spectrograms were replaced, and how many could not be."""
    replaced = failed = 0
    for audio_path in sorted(settings.audio_dir.iterdir()):
        image_path = audio_path.with_suffix(".png")
        if audio_path.suffix not in (".wav", ".mp3", ".flac") or not image_path.exists():
            continue
        try:
            save_spectrogram(audio_path, image_path, settings.spectrogram)
            replaced += 1
            logger.info("Replaced %s", image_path.name)
        except Exception:
            # The old one stays.
            failed += 1
            logger.exception("Could not replace %s", image_path.name)
    return replaced, failed


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    replaced, failed = rebuild(Settings())
    logger.info("Replaced %d spectrograms, %d failed", replaced, failed)
    raise SystemExit(1 if failed else 0)
