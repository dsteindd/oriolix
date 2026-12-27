namespace WebApp.API.Infrastructure;

public static class SettingsExtensions
{
    /// <summary>Reads the configuration section named like the type. Missing values keep their defaults.</summary>
    public static T GetSettings<T>(this IConfiguration configuration) where T : class, new()
    {
        return configuration.GetSection(typeof(T).Name).Get<T>() ?? new T();
    }

    /// <summary>Makes the section named like the type injectable and returns it.</summary>
    public static T AddSettings<T>(this IServiceCollection services, IConfiguration configuration)
        where T : class, new()
    {
        var settings = configuration.GetSettings<T>();
        services.AddSingleton(settings);
        return settings;
    }
}
