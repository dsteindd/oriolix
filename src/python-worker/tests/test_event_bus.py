"""Runs the event bus against stand-ins for the broker."""
import asyncio
import json
from contextlib import asynccontextmanager
from types import SimpleNamespace

from worker.event_bus import INTERRUPTIONS, EventBus, Subscription
from worker.events import (
    FilePreprocessedIntegrationEvent,
    FilePreprocessingFailedIntegrationEvent,
    FileUploadedIntegrationEvent,
)
from worker.settings import RabbitMqSettings

EVENT = {"FileId": "1", "FileName": "a", "SpecFileName": "b", "DenoiseFileName": "c", "SpecDenoiseFileName": "d"}


class Exchange:
    def __init__(self):
        self.published = []

    async def publish(self, message, routing_key):
        self.published.append((routing_key, message))


def deliver(body, headers, redelivered):
    """Returns the message that is published in response, and how often the handler has run."""

    @asynccontextmanager
    async def process(requeue):
        yield

    handled = []
    bus = EventBus(RabbitMqSettings(), [Subscription(
        FileUploadedIntegrationEvent,
        handle=lambda event: handled.append(event) or FilePreprocessedIntegrationEvent(event.file_id, 1.0, 8000),
        on_error=lambda event, error: FilePreprocessingFailedIntegrationEvent(event.file_id),
    )])
    exchange = Exchange()
    asyncio.run(bus._process(exchange, SimpleNamespace(
        body=body, headers=headers, redelivered=redelivered, process=process,
        routing_key="FileUploadedIntegrationEvent",
    )))
    [(routing_key, message)] = exchange.published
    return routing_key, message, len(handled)


def test_a_new_event_is_handled():
    routing_key, _, handled = deliver(json.dumps(EVENT).encode(), {}, redelivered=False)
    assert (routing_key, handled) == ("FilePreprocessedIntegrationEvent", 1)


def test_an_event_that_keeps_crashing_the_worker_fails_in_the_end():
    body, headers = json.dumps(EVENT).encode(), {}
    for interruptions in (1, 2):
        # The worker crashed, so the broker delivers the event again. It goes back to the end of the queue.
        routing_key, message, handled = deliver(body, headers, redelivered=True)
        assert (routing_key, handled) == ("FileUploadedIntegrationEvent", 0)
        assert message.headers[INTERRUPTIONS] == interruptions
        body, headers = message.body, message.headers

    # It still gets its chance as long as the limit is not reached.
    assert deliver(body, headers, redelivered=False)[0] == "FilePreprocessedIntegrationEvent"

    routing_key, _, handled = deliver(body, headers, redelivered=True)
    assert (routing_key, handled) == ("FilePreprocessingFailedIntegrationEvent", 0)
