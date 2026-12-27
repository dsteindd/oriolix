using RabbitMQ.Client;
using RabbitMQ.Client.Events;
using RabbitMQ.Client.Exceptions;

namespace WebApp.API.EventBus;

/// <summary>Receives the subscribed events and hands each one to its handlers in a scope of its own.</summary>
public class RabbitMqConsumer(
    RabbitMqConnection connection,
    RabbitMQSettings settings,
    IEnumerable<EventSubscription> subscriptions,
    IServiceScopeFactory scopeFactory,
    ILogger<RabbitMqConsumer> logger
) : BackgroundService
{
    private static readonly TimeSpan RetryDelay = TimeSpan.FromSeconds(10);

    private readonly Dictionary<string, EventSubscription> _subscriptions =
        subscriptions.ToDictionary(s => s.EventName);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await using var channel = await OpenChannelAsync(stoppingToken);

        var consumer = new AsyncEventingBasicConsumer(channel);
        consumer.ReceivedAsync += (_, delivery) => HandleAsync(channel, delivery, stoppingToken);
        await channel.BasicConsumeAsync(
            settings.SubscriptionClientName,
            autoAck: false,
            consumer: consumer,
            cancellationToken: stoppingToken);

        logger.LogInformation("Listening for {EventNames}", _subscriptions.Keys);

        await Task.Delay(Timeout.Infinite, stoppingToken);
    }

    /// <summary>The broker may come up after the application, so this waits for it.</summary>
    private async Task<IChannel> OpenChannelAsync(CancellationToken stoppingToken)
    {
        while (true)
        {
            try
            {
                var channel = await connection.OpenChannelAsync(options: null, stoppingToken);
                await channel.QueueDeclareAsync(
                    settings.SubscriptionClientName,
                    durable: true,
                    exclusive: false,
                    autoDelete: false,
                    cancellationToken: stoppingToken);

                foreach (var eventName in _subscriptions.Keys)
                {
                    await channel.QueueBindAsync(
                        settings.SubscriptionClientName,
                        RabbitMqConnection.ExchangeName,
                        eventName,
                        cancellationToken: stoppingToken);
                }

                return channel;
            }
            catch (Exception ex) when (ex is BrokerUnreachableException or OperationInterruptedException or IOException)
            {
                logger.LogWarning("RabbitMQ is not reachable, retrying in {Delay}: {Message}", RetryDelay, ex.Message);
                await Task.Delay(RetryDelay, stoppingToken);
            }
        }
    }

    private async Task HandleAsync(IChannel channel, BasicDeliverEventArgs delivery, CancellationToken stoppingToken)
    {
        try
        {
            if (_subscriptions.TryGetValue(delivery.RoutingKey, out var subscription))
            {
                await using var scope = scopeFactory.CreateAsyncScope();
                await subscription.HandleAsync(scope.ServiceProvider, delivery.Body, stoppingToken);
            }
            else
            {
                logger.LogWarning("No subscription for event {EventName}", delivery.RoutingKey);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // Not acknowledged: the broker delivers the event again after the restart.
            return;
        }
        catch (Exception ex)
        {
            // The database may be restarting, so there is a second attempt. A third one would fail as well.
            logger.LogError(ex, "Could not handle event {EventName}", delivery.RoutingKey);
            if (!delivery.Redelivered)
            {
                await Task.Delay(RetryDelay, stoppingToken);
                await channel.BasicNackAsync(delivery.DeliveryTag, multiple: false, requeue: true, stoppingToken);
                return;
            }
        }

        await channel.BasicAckAsync(delivery.DeliveryTag, multiple: false, stoppingToken);
    }
}
