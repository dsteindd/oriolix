using RabbitMQ.Client;

namespace WebApp.API.EventBus;

/// <summary>
///     The application's single connection. It is opened on first use; afterwards the client library restores it
///     together with its channels, bindings and consumers whenever it is lost.
/// </summary>
public sealed class RabbitMqConnection(RabbitMQSettings settings) : IAsyncDisposable
{
    public const string ExchangeName = "annotation-event-bus";

    private readonly SemaphoreSlim _lock = new(1, 1);
    private readonly ConnectionFactory _factory = new()
    {
        HostName = settings.EventBusConnection,
        UserName = settings.EventBusUserName,
        Password = settings.EventBusPassword,
        ClientProvidedName = settings.SubscriptionClientName,
        AutomaticRecoveryEnabled = true,
        TopologyRecoveryEnabled = true
    };

    private IConnection? _connection;

    /// <summary>Opens a channel on which the exchange is known to exist.</summary>
    public async Task<IChannel> OpenChannelAsync(CreateChannelOptions? options, CancellationToken cancellationToken)
    {
        var connection = await GetConnectionAsync(cancellationToken);
        var channel = await connection.CreateChannelAsync(options, cancellationToken);
        await channel.ExchangeDeclareAsync(ExchangeName, ExchangeType.Direct, cancellationToken: cancellationToken);
        return channel;
    }

    public async ValueTask DisposeAsync()
    {
        if (_connection != null) await _connection.DisposeAsync();
        _lock.Dispose();
    }

    private async Task<IConnection> GetConnectionAsync(CancellationToken cancellationToken)
    {
        if (_connection != null) return _connection;

        await _lock.WaitAsync(cancellationToken);
        try
        {
            return _connection ??= await _factory.CreateConnectionAsync(cancellationToken);
        }
        finally
        {
            _lock.Release();
        }
    }
}
