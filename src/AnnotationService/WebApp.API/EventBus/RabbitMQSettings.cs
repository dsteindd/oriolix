namespace WebApp.API.EventBus;

public class RabbitMQSettings
{
    public string EventBusConnection { get; set; } = "localhost";
    public string EventBusUserName { get; set; } = "guest";
    public string EventBusPassword { get; set; } = "guest";
    public int EventBusRetryCount { get; set; } = 5;
    public string SubscriptionClientName { get; set; } = "Annotations";
}
