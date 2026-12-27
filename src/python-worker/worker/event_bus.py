"""Receives events from RabbitMQ, runs their handlers and publishes the results."""
import asyncio
import logging
from dataclasses import dataclass
from typing import Callable

import aio_pika
from aio_pika.abc import AbstractExchange, AbstractIncomingMessage

from worker.events import IntegrationEvent
from worker.settings import RabbitMqSettings

logger = logging.getLogger(__name__)

INTERRUPTIONS = "x-interruptions"
MAX_INTERRUPTIONS = 3


@dataclass(frozen=True)
class Subscription:
    event_type: type[IntegrationEvent]
    # Runs in a thread, because it blocks. Returns the event to publish.
    handle: Callable[[IntegrationEvent], IntegrationEvent]
    # Creates the event to publish when handling fails.
    on_error: Callable[[IntegrationEvent, Exception], IntegrationEvent]


class EventBus:
    def __init__(self, settings: RabbitMqSettings, subscriptions: list[Subscription]):
        self._settings = settings
        self._subscriptions = {s.event_type.__name__: s for s in subscriptions}

    async def run(self) -> None:
        """Consumes until cancelled. Lost connections are restored, including the queue and its bindings."""
        connection = await self._connect()
        async with connection:
            channel = await connection.channel()
            # Handlers use all cores, so there is no point in running several.
            await channel.set_qos(prefetch_count=1)
            exchange = await channel.declare_exchange(self._settings.exchange, durable=False)
            queue = await channel.declare_queue(self._settings.queue, durable=True)
            for name in self._subscriptions:
                await queue.bind(exchange, routing_key=name)

            await queue.consume(lambda message: self._process(exchange, message))
            logger.info("Listening for %s", ", ".join(self._subscriptions))
            await asyncio.Future()

    async def _connect(self) -> aio_pika.abc.AbstractRobustConnection:
        while True:
            try:
                return await aio_pika.connect_robust(
                    host=self._settings.host,
                    port=self._settings.port,
                    login=self._settings.user,
                    password=self._settings.password,
                )
            except (ConnectionError, OSError) as error:
                logger.warning("RabbitMQ is not reachable, retrying in 5 s: %s", error)
                await asyncio.sleep(5)

    async def _process(self, exchange: AbstractExchange, message: AbstractIncomingMessage) -> None:
        # Leaving this block with an error drops the message: it would fail again.
        async with message.process(requeue=False):
            subscription = self._subscriptions[message.routing_key]
            event = subscription.event_type.from_json(message.body)
            logger.info("Received %s", event)
            interruptions = message.headers.get(INTERRUPTIONS, 0)
            if message.redelivered:
                # Either the worker was restarted or this event made it crash, for example for lack of memory. The
                # count travels with the message, so that such an event cannot block all others forever.
                interruptions += 1
                if interruptions < MAX_INTERRUPTIONS:
                    await exchange.publish(
                        aio_pika.Message(
                            message.body,
                            headers={INTERRUPTIONS: interruptions},
                            delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
                        ),
                        routing_key=message.routing_key,
                    )
                    return

            try:
                if interruptions >= MAX_INTERRUPTIONS:
                    raise RuntimeError(f"The worker stopped {interruptions} times while handling this event")
                result = await asyncio.to_thread(subscription.handle, event)
            except Exception as error:
                logger.exception("Could not handle %s", message.routing_key)
                result = subscription.on_error(event, error)

            await exchange.publish(
                aio_pika.Message(result.to_json(), delivery_mode=aio_pika.DeliveryMode.PERSISTENT),
                routing_key=type(result).__name__,
            )
            logger.info("Published %s", type(result).__name__)
