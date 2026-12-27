import asyncio
import logging
import signal
from functools import partial

from worker.classification import classify
from worker.event_bus import EventBus, Subscription
from worker.events import (
    ClassificationFailedIntegrationEvent,
    ClassificationRequestedIntegrationEvent,
    FilePreprocessingFailedIntegrationEvent,
    FileUploadedIntegrationEvent,
)
from worker.preprocessing import preprocess
from worker.settings import Settings


async def main() -> None:
    settings = Settings()
    bus = EventBus(
        settings.rabbitmq,
        [
            Subscription(
                FileUploadedIntegrationEvent,
                handle=partial(preprocess, settings=settings),
                on_error=lambda event, error: FilePreprocessingFailedIntegrationEvent(event.file_id),
            ),
            Subscription(
                ClassificationRequestedIntegrationEvent,
                handle=partial(classify, settings=settings),
                on_error=lambda event, error: ClassificationFailedIntegrationEvent(
                    event.network_id, event.audio_file_id, str(error)
                ),
            ),
        ],
    )

    run = asyncio.create_task(bus.run())
    asyncio.get_running_loop().add_signal_handler(signal.SIGTERM, run.cancel)
    try:
        await run
    except asyncio.CancelledError:
        logging.info("Stopped")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    asyncio.run(main())
