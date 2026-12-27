using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using WebApp.API.Application.Files;
using WebApp.API.Data;
using WebApp.API.EventBus;
using WebApp.API.Infrastructure.FileSystem;
using WebApp.API.Models;
using WebApp.API.Models.AudioFiles;
using WebApp.API.Models.Projects;

namespace WebApp.API.Tests;

/// <summary>The real application with an in-memory database and stand-ins for the broker and the virus scanner.</summary>
public sealed class TestApplication : WebApplicationFactory<Program>
{
    public const string Password = "Passw0rd";

    private readonly SqliteConnection _connection = new("Data Source=:memory:");
    private readonly string _storage = Path.Combine(Path.GetTempPath(), $"oriolix-tests-{Guid.NewGuid()}");

    public FakeEventBus EventBus { get; } = new();
    public FakeVirusScanner VirusScanner { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        _connection.Open();
        builder.UseEnvironment("Development");
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IDbContextOptionsConfiguration<ApplicationDbContext>>();
            services.AddDbContext<ApplicationDbContext>(options => options.UseSqlite(_connection));

            services.RemoveAll<IHostedService>();
            services.AddSingleton<IEventBus>(EventBus);
            services.AddSingleton<IVirusScanner>(VirusScanner);

            // Path.Join in the storages appends this to the content root.
            services.AddSingleton(new FileSystemSettings
            {
                PathPrefix = Path.GetRelativePath(ContentRoot, _storage)
            });
        });
    }

    private static string ContentRoot => Path.GetFullPath(
        Path.Combine(AppContext.BaseDirectory, "../../../../WebApp.API"));

    public async Task<T> Database<T>(Func<ApplicationDbContext, Task<T>> action)
    {
        await using var scope = Services.CreateAsyncScope();
        return await action(scope.ServiceProvider.GetRequiredService<ApplicationDbContext>());
    }

    /// <summary>What happens when an event of the worker arrives.</summary>
    public async Task Handle<T>(T @event) where T : IntegrationEvent
    {
        await using var scope = Services.CreateAsyncScope();
        await scope.ServiceProvider
            .GetRequiredService<IIntegrationEventHandler<T>>()
            .Handle(@event, CancellationToken.None);
    }

    public async Task<ApplicationUser> AddUser(string name)
    {
        await using var scope = Services.CreateAsyncScope();
        var user = new ApplicationUser
        {
            UserName = $"{name}@test.de",
            Email = $"{name}@test.de",
            EmailConfirmed = true,
            FirstName = name,
            LastName = "Test",
            Address = Address.NewAddress("Street", 1, "12345", "DE")
        };
        var result = await scope.ServiceProvider
            .GetRequiredService<UserManager<ApplicationUser>>()
            .CreateAsync(user, Password);
        Assert.True(result.Succeeded);
        return user;
    }

    public async Task<ApiClient> SignIn(string mail, string password = Password)
    {
        var client = new ApiClient(CreateClient());
        await client.SignIn(mail, password);
        return client;
    }

    public Task<Project> AddProject(ApplicationUser owner, params ApplicationUser[] members)
    {
        return Database(async context =>
        {
            var project = Project.New(owner.Id, owner.FullName, "Project", null);
            var labelSet = await context.LabelSets.FirstAsync(ls => ls.Name == "Bird Sound Types");
            project.SetLabelSets(labelSet.Id, null);
            foreach (var member in members) project.AddMember(owner.Id, member.Id, member.FullName);
            context.Add(project);
            await context.SaveChangesAsync();
            return project;
        });
    }

    /// <summary>Adds a preprocessed file. The storage holds content for the audio but no spectrogram.</summary>
    public Task<AudioFile> AddFile(Project project, string name = "blackbird.wav")
    {
        return Database(async context =>
        {
            var file = AudioFile.New(project.OwnerId, project.Id, name);
            file.FinishPreProcessing(duration: 10, sampleRate: 44100);
            context.Add(file);
            await context.SaveChangesAsync();
            await Storage.SaveAudioFileAsync(
                new MemoryStream("0123456789"u8.ToArray()), file.Id, file.Format, CancellationToken.None);
            return file;
        });
    }

    public IAudioFileStorage Storage => Services.GetRequiredService<IAudioFileStorage>();

    public Task<Guid> AnyLabelId()
    {
        return Database(context => context.Labels.Where(l => l.Name == "Song").Select(l => l.Id).FirstAsync());
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _connection.DisposeAsync();
        if (Directory.Exists(_storage)) Directory.Delete(_storage, recursive: true);
    }
}

public sealed class FakeEventBus : IEventBus
{
    public List<IntegrationEvent> Published { get; } = [];
    public bool IsAvailable { get; set; } = true;

    public Task PublishAsync(IntegrationEvent @event, CancellationToken cancellationToken)
    {
        if (!IsAvailable) throw new Application.ServiceUnavailableException("down");
        Published.Add(@event);
        return Task.CompletedTask;
    }
}

public sealed class FakeVirusScanner : IVirusScanner
{
    public long ScannedBytes { get; private set; }
    public ScanResult Result { get; set; } = ScanResult.Clean;

    public async Task<ScanResult> ScanFile(Stream fileStream, CancellationToken cancellationToken)
    {
        var content = new MemoryStream();
        await fileStream.CopyToAsync(content, cancellationToken);
        ScannedBytes = content.Length;
        return Result;
    }
}
