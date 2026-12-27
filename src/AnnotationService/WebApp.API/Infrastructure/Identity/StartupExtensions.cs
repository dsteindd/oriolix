using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using WebApp.API.Models;

namespace WebApp.API.Infrastructure.Identity;

public static class StartupExtensions
{
    /// <summary>
    ///     The SPA and the API share one origin, so the login cookie of ASP.NET Identity authenticates both. Scripts
    ///     cannot read it, and it is also sent with images and audio, which cannot carry a bearer token.
    /// </summary>
    public static IServiceCollection AddIdentityWithCookies(this IServiceCollection services)
    {
        services.AddIdentity<ApplicationUser, ApplicationRole>(options =>
            {
                options.SignIn.RequireConfirmedAccount = true;
                options.Password = new PasswordOptions
                {
                    RequiredLength = 6,
                    RequiredUniqueChars = 4,
                    RequireLowercase = true,
                    RequireUppercase = true,
                    RequireDigit = true,
                    RequireNonAlphanumeric = false
                };
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
            })
            .AddEntityFrameworkStores<ApplicationDbContext>()
            .AddDefaultTokenProviders()
            .AddDefaultUI();

        // Role changes reach open sessions within this interval.
        services.Configure<SecurityStampValidatorOptions>(options =>
            options.ValidationInterval = TimeSpan.FromMinutes(5));

        services.ConfigureApplicationCookie(options =>
        {
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Lax;
            options.Events.OnRedirectToLogin = AnswerApiWith(StatusCodes.Status401Unauthorized);
            options.Events.OnRedirectToAccessDenied = AnswerApiWith(StatusCodes.Status403Forbidden);
        });

        return services;
    }

    /// <summary>Pages are redirected as usual. API clients get a status code instead of a login page.</summary>
    private static Func<RedirectContext<CookieAuthenticationOptions>, Task> AnswerApiWith(int statusCode)
    {
        return context =>
        {
            if (context.Request.Path.StartsWithSegments("/api")) context.Response.StatusCode = statusCode;
            else context.Response.Redirect(context.RedirectUri);

            return Task.CompletedTask;
        };
    }
}
