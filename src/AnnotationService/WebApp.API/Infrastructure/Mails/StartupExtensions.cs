using System.Net.Mail;
using Microsoft.AspNetCore.Identity.UI.Services;

namespace WebApp.API.Infrastructure.Mails;

public static class StartupExtensions
{
    public static IServiceCollection AddMailSender(
        this IServiceCollection services,
        IConfiguration configuration,
        IWebHostEnvironment environment)
    {
        var settings = services.AddSettings<SmtpSettings>(configuration);
        settings.Validate();

        if (settings.DeliveryMethod == SmtpDeliveryMethod.SpecifiedPickupDirectory)
        {
            settings.PickupDirectoryLocation =
                Path.Combine(environment.ContentRootPath, settings.PickupDirectoryLocation);
            Directory.CreateDirectory(settings.PickupDirectoryLocation);
        }

        services.AddTransient<IEmailSender, SmtpEmailSender>();
        return services;
    }
}
