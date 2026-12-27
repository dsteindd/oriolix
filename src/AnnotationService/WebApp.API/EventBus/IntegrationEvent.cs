using System.Text.Json.Serialization;

namespace WebApp.API.EventBus;

/// <summary>Base of all messages. The routing key of an event is the name of its type.</summary>
public record IntegrationEvent
{
    [JsonInclude] public Guid Id { get; private init; } = Guid.NewGuid();
}
