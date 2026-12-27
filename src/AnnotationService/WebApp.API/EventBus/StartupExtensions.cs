using WebApp.API.Application.Classification.IntegrationEvents;
using WebApp.API.Application.Files.IntegrationEvents;
using WebApp.API.Infrastructure;

namespace WebApp.API.EventBus;

public static class StartupExtensions
{
    public static IServiceCollection AddEventBus(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSettings<RabbitMQSettings>(configuration);
        services.AddSingleton<RabbitMqConnection>();
        services.AddSingleton<IEventBus, RabbitMqEventBus>();
        services.AddHostedService<RabbitMqConsumer>();

        return services
            .Subscribe<FilePreprocessedIntegrationEvent, FilePreprocessedIntegrationEventHandler>()
            .Subscribe<FilePreprocessingFailedIntegrationEvent, FilePreprocessingFailedIntegrationEventHandler>()
            .Subscribe<ClassificationDoneIntegrationEvent, ClassificationDoneIntegrationEventHandler>()
            .Subscribe<ClassificationFailedIntegrationEvent, ClassificationFailedIntegrationEventHandler>();
    }

    private static IServiceCollection Subscribe<TEvent, THandler>(this IServiceCollection services)
        where TEvent : IntegrationEvent
        where THandler : class, IIntegrationEventHandler<TEvent>
    {
        services.AddScoped<IIntegrationEventHandler<TEvent>, THandler>();
        services.AddSingleton(EventSubscription.For<TEvent>());
        return services;
    }
}
