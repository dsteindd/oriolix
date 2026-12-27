using System.Text.Json;

namespace WebApp.API.EventBus;

/// <summary>Connects the name of an event with the code that deserializes and handles it.</summary>
public sealed class EventSubscription
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    private readonly Func<IServiceProvider, ReadOnlyMemory<byte>, CancellationToken, Task> _handle;

    private EventSubscription(
        string eventName,
        Func<IServiceProvider, ReadOnlyMemory<byte>, CancellationToken, Task> handle)
    {
        EventName = eventName;
        _handle = handle;
    }

    public string EventName { get; }

    public static EventSubscription For<TEvent>() where TEvent : IntegrationEvent
    {
        return new EventSubscription(typeof(TEvent).Name, async (services, body, cancellationToken) =>
        {
            var @event = JsonSerializer.Deserialize<TEvent>(body.Span, JsonOptions)
                         ?? throw new JsonException($"Empty {typeof(TEvent).Name}");

            foreach (var handler in services.GetServices<IIntegrationEventHandler<TEvent>>())
            {
                await handler.Handle(@event, cancellationToken);
            }
        });
    }

    public Task HandleAsync(IServiceProvider services, ReadOnlyMemory<byte> body, CancellationToken cancellationToken)
    {
        return _handle(services, body, cancellationToken);
    }
}
