using System.Security.Cryptography.X509Certificates;
using Microsoft.AspNetCore.DataProtection;

namespace WebApp.API.Infrastructure.DataProtection;

public static class StartupExtensions
{
    private const string CertificatePath = "./certs/data-protection-cert.pfx";

    /// <summary>
    ///     The keys encrypt cookies and mail confirmation tokens. They are stored encrypted with a certificate, which
    ///     only development may do without.
    /// </summary>
    public static IServiceCollection AddDataProtection(
        this IServiceCollection services,
        IConfiguration configuration,
        IWebHostEnvironment environment)
    {
        var dataProtection = services.AddDataProtection()
            .SetApplicationName("Annotation Service")
            .PersistKeysToFileSystem(new DirectoryInfo("./temp-keys/"));

        if (File.Exists(CertificatePath))
        {
            var settings = configuration.GetSettings<DataProtectionConfiguration>();
            dataProtection.ProtectKeysWithCertificate(
                X509CertificateLoader.LoadPkcs12FromFile(CertificatePath, settings.CertPassword));
        }
        else if (!environment.IsDevelopment())
        {
            throw new InvalidOperationException(
                $"The data protection certificate {CertificatePath} is missing. The README describes how to create it.");
        }

        return services;
    }
}
