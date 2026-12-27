using System.Globalization;
using Microsoft.AspNetCore.HttpOverrides;
using Serilog;
using WebApp.API.Infrastructure;
using WebApp.API.Infrastructure.Health;
using WebApp.API.Infrastructure.Persistence;

CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSerilog(logger => logger.ReadFrom.Configuration(builder.Configuration));
builder.Services.AddInfrastructure(builder.Configuration, builder.Environment);

var app = builder.Build();

// The reverse proxy terminates TLS. Its address is not known in advance, so it is trusted from anywhere: the
// container must not be reachable except through the proxy.
var forwardedHeaders = new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
};
forwardedHeaders.KnownIPNetworks.Clear();
forwardedHeaders.KnownProxies.Clear();
app.UseForwardedHeaders(forwardedHeaders);

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.UseMigrationsEndPoint();
    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    app.UseHsts();
}

app.UseStaticFiles();
app.UseCookiePolicy();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapRazorPages();
app.MapHealth();
app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallbackToFile("index.html");

await app.InitializeDatabaseAsync();
await app.RunAsync();
