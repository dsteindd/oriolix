using Microsoft.AspNetCore.Http.Features;
using nClam;
using WebApp.API.Application.Annotations;
using WebApp.API.Application.Files;
using WebApp.API.EventBus;
using WebApp.API.Infrastructure.AudioFileStorage;
using WebApp.API.Infrastructure.DataProtection;
using WebApp.API.Infrastructure.FileSystem;
using WebApp.API.Infrastructure.Health;
using WebApp.API.Infrastructure.Identity;
using WebApp.API.Infrastructure.Mails;
using WebApp.API.Infrastructure.NetworkModelStorage;
using WebApp.API.Infrastructure.Persistence;
using WebApp.API.Infrastructure.Spectrograms;
using WebApp.API.Infrastructure.VirusScanner;
using WebApp.API.Infrastructure.Web;
using WebApp.API.Models.AudioFiles;
using WebApp.API.Models.Classification;
using WebApp.API.Settings;

namespace WebApp.API.Infrastructure;

public static class StartupExtensions
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration,
        IWebHostEnvironment environment)
    {
        services.AddSettings<OperatorSettings>(configuration);

        return services
            .AddApplication()
            .AddEventBus(configuration)
            .AddDatabaseContext(configuration, environment)
            .AddIdentityWithCookies()
            .AddDataProtection(configuration, environment)
            .AddMailSender(configuration, environment)
            .AddClamVirusScanner(configuration)
            .AddFileStorage(configuration)
            .AddHealthMonitoring(configuration)
            .AddWebApi();
    }

    private static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddMediatR(options => options.RegisterServicesFromAssemblyContaining<Program>());
        services.AddHttpContextAccessor();
        services.AddScoped<IUserContextAccessor, UserContextAccessor>();
        services.AddScoped<IProjectAccess, ProjectAccess>();
        services.AddScoped<AnnotationExporter>();
        return services;
    }

    private static IServiceCollection AddFileStorage(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSettings<FileSystemSettings>(configuration);
        services.AddSettings<SpectrogramCacheSettings>(configuration);
        services.AddSettings<PreprocessingSettings>(configuration);
        services.AddSingleton<IAudioFileStorage, FileSystemAudioFileStorage>();
        services.AddSingleton<INetworkModelStorage, FileSystemNetworkModelStorage>();
        services.AddSingleton<ISpectrogramImages, SpectrogramImages>();

        // Recordings and networks may be of any size. Whatever exceeds the default memory threshold goes to disk.
        services.Configure<FormOptions>(options => options.MultipartBodyLengthLimit = long.MaxValue);
        return services;
    }

    private static IServiceCollection AddClamVirusScanner(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var settings = services.AddSettings<ClamAVConfiguration>(configuration);
        services.AddScoped<IVirusScanner, ClamAVVirusScanner>();
        services.AddScoped<IClamClient>(_ => new ClamClient(settings.Server, settings.Port)
        {
            MaxStreamSize = settings.MaxStreamSizeMegabytes * 1024L * 1024L
        });
        return services;
    }
}
