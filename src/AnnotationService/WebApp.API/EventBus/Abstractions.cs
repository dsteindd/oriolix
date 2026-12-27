namespace WebApp.API.EventBus;

public interface IEventBus
{
    /// <exception cref="ServiceUnavailableException">The event could not be handed over to a consumer's queue.</exception>
    Task PublishAsync(IntegrationEvent @event, CancellationToken cancellationToken);
}

public interface IIntegrationEventHandler<in TEvent> where TEvent : IntegrationEvent
{
    Task Handle(TEvent @event, CancellationToken cancellationToken);
}
