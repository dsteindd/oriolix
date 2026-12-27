using System.Text.Json;
using RabbitMQ.Client;
using RabbitMQ.Client.Exceptions;

namespace WebApp.API.EventBus;

public class RabbitMqEventBus(
    RabbitMqConnection connection,
    RabbitMQSettings settings,
    ILogger<RabbitMqEventBus> logger
) : IEventBus
{
    // With confirms an event that reaches no queue is reported instead of being dropped silently.
    private static readonly CreateChannelOptions ConfirmedChannel = new(
        publisherConfirmationsEnabled: true,
        publisherConfirmationTrackingEnabled: true);

    public async Task PublishAsync(IntegrationEvent @event, CancellationToken cancellationToken)
    {
        var eventName = @event.GetType().Name;
        var body = JsonSerializer.SerializeToUtf8Bytes(@event, @event.GetType());

        for (var attempt = 0;; attempt++)
        {
            try
            {
                await PublishOnceAsync(eventName, body, cancellationToken);
                return;
            }
            catch (PublishException ex) when (ex.IsReturn)
            {
                throw new ServiceUnavailableException("The processing service is not available", ex);
            }
            catch (Exception ex) when (IsConnectionProblem(ex))
            {
                if (attempt >= settings.EventBusRetryCount)
                {
                    throw new ServiceUnavailableException("The message broker is not available", ex);
                }

                logger.LogWarning(ex, "Could not publish {EventName} {EventId}, retrying", eventName, @event.Id);
                await Task.Delay(TimeSpan.FromMilliseconds(250 * Math.Pow(2, attempt)), cancellationToken);
            }
        }
    }

    private async Task PublishOnceAsync(string eventName, byte[] body, CancellationToken cancellationToken)
    {
        await using var channel = await connection.OpenChannelAsync(ConfirmedChannel, cancellationToken);
        await channel.BasicPublishAsync(
            RabbitMqConnection.ExchangeName,
            routingKey: eventName,
            mandatory: true,
            basicProperties: new BasicProperties { Persistent = true },
            body: body,
            cancellationToken: cancellationToken);
    }

    private static bool IsConnectionProblem(Exception exception)
    {
        return exception is BrokerUnreachableException or OperationInterruptedException or PublishException or IOException;
    }
}
