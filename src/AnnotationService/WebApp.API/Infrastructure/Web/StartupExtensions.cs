using System.Text.Json.Serialization;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;

namespace WebApp.API.Infrastructure.Web;

public static class StartupExtensions
{
    public const string AntiforgeryHeader = "X-XSRF-TOKEN";

    public static IServiceCollection AddWebApi(this IServiceCollection services)
    {
        services.AddProblemDetails();
        services.AddExceptionHandler<ApiExceptionHandler>();
        services.AddValidatorsFromAssemblyContaining<Program>();

        // The browser attaches the login cookie on its own, so writes have to prove that they come from the SPA.
        services.AddAntiforgery(options => options.HeaderName = AntiforgeryHeader);

        services.AddControllers(options =>
            {
                options.Filters.Add<AutoValidateAntiforgeryTokenAttribute>();
                options.Filters.Add<ValidationFilter>();
            })
            .AddJsonOptions(options =>
                options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
        services.AddRazorPages();

        services.Configure<CookiePolicyOptions>(options =>
        {
            options.CheckConsentNeeded = _ => true;
            options.MinimumSameSitePolicy = SameSiteMode.Lax;
        });

        services.AddSwaggerGen();

        return services;
    }
}
