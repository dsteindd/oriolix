using System.Net;
using System.Net.Http.Headers;
using Microsoft.EntityFrameworkCore;
using WebApp.API.Application.Files;
using WebApp.API.Application.Files.IntegrationEvents;

namespace WebApp.API.Tests;

public class AudioFileTests
{
    private static readonly byte[] Content = [1, 2, 3, 4, 5];

    [Theory]
    [InlineData("a.wav", "audio/x-wav")]
    [InlineData("a.MP3", "audio/mpeg")]
    [InlineData("a.flac", "audio/flac")]
    public async Task An_upload_is_scanned_stored_and_handed_to_the_worker(string name, string contentType)
    {
        await using var app = new TestApplication();
        var (client, uploads) = await Prepare(app);

        var response = await client.Upload(uploads, name, contentType, Content);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(Content.Length, app.VirusScanner.ScannedBytes);
        var published = Assert.IsType<FileUploadedIntegrationEvent>(Assert.Single(app.EventBus.Published));
        Assert.Equal(Content, await File.ReadAllBytesAsync(published.FileName));
        Assert.Equal(AudioFileStatus.Processing, await StatusOf(client, uploads));
    }

    [Theory]
    [InlineData("a.txt", "text/plain")]
    [InlineData("a.ogg", "audio/mpeg")]
    public async Task Unsupported_files_are_rejected(string name, string contentType)
    {
        await using var app = new TestApplication();
        var (client, uploads) = await Prepare(app);

        var response = await client.Upload(uploads, name, contentType, Content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(app.EventBus.Published);
    }

    [Fact]
    public async Task An_infected_file_is_rejected()
    {
        await using var app = new TestApplication();
        app.VirusScanner.Result = ScanResult.Rejected("Virus Found!");
        var (client, uploads) = await Prepare(app);

        var response = await client.Upload(uploads, "a.wav", "audio/wav", Content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Virus Found!", await response.Content.ReadAsStringAsync());
        Assert.Equal(0, await app.Database(context => context.AudioFiles.CountAsync()));
    }

    [Fact]
    public async Task Nothing_is_kept_when_the_worker_cannot_be_reached()
    {
        await using var app = new TestApplication();
        app.EventBus.IsAvailable = false;
        var (client, uploads) = await Prepare(app);

        var response = await client.Upload(uploads, "a.wav", "audio/wav", Content);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal(0, await app.Database(context => context.AudioFiles.CountAsync()));
    }

    [Fact]
    public async Task Audio_can_be_seeked()
    {
        await using var app = new TestApplication();
        var owner = await app.AddUser("owner");
        var file = await app.AddFile(await app.AddProject(owner));
        var client = await app.SignIn(owner.Email!);

        var request = new HttpRequestMessage(HttpMethod.Get, $"/api/files/{file.Id}/download?denoise=true");
        request.Headers.Range = new RangeHeaderValue(2, 4);
        var response = await client.Http.SendAsync(request);

        Assert.Equal(HttpStatusCode.PartialContent, response.StatusCode);
        Assert.Equal("234", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task A_failed_file_can_be_processed_again()
    {
        await using var app = new TestApplication();
        var (client, uploads) = await Prepare(app);
        await client.Upload(uploads, "a.wav", "audio/wav", Content);
        var id = Assert.Single(await client.Get<List<AudioFileDto>>(uploads)).Id;
        Task<HttpResponseMessage> Retry() => client.Send(HttpMethod.Post, $"/api/files/{id}/preprocessing");

        // Nothing is wrong yet.
        Assert.Equal(HttpStatusCode.BadRequest, (await Retry()).StatusCode);

        await app.Handle(new FilePreprocessingFailedIntegrationEvent(id));
        Assert.Equal(AudioFileStatus.Failed, await StatusOf(client, uploads));

        app.EventBus.IsAvailable = false;
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await Retry()).StatusCode);
        Assert.Equal(AudioFileStatus.Failed, await StatusOf(client, uploads));

        app.EventBus.IsAvailable = true;
        Assert.Equal(HttpStatusCode.NoContent, (await Retry()).StatusCode);
        Assert.Equal(AudioFileStatus.Processing, await StatusOf(client, uploads));
        var requests = app.EventBus.Published.Cast<FileUploadedIntegrationEvent>().ToList();
        Assert.Equal(2, requests.Count);
        Assert.Equal(requests[0].FileName, requests[1].FileName);

        // A late failure of the first attempt does not take back the success of the second one.
        await app.Handle(new FilePreprocessedIntegrationEvent(id, 10, 44100));
        await app.Handle(new FilePreprocessingFailedIntegrationEvent(id));
        Assert.Equal(AudioFileStatus.Ready, await StatusOf(client, uploads));
        Assert.Equal(HttpStatusCode.BadRequest, (await Retry()).StatusCode);
    }

    [Fact]
    public async Task A_file_without_an_answer_from_the_worker_can_be_processed_again()
    {
        await using var app = new TestApplication();
        var (client, uploads) = await Prepare(app);
        await client.Upload(uploads, "a.wav", "audio/wav", Content);
        var id = Assert.Single(await client.Get<List<AudioFileDto>>(uploads)).Id;
        await app.Database(context => context.AudioFiles.ExecuteUpdateAsync(
            f => f.SetProperty(x => x.PreprocessingRequestedOn, DateTime.UtcNow.AddHours(-2))));

        Assert.Equal(AudioFileStatus.Overdue, await StatusOf(client, uploads));
        var response = await client.Send(HttpMethod.Post, $"/api/files/{id}/preprocessing");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(AudioFileStatus.Processing, await StatusOf(client, uploads));
    }

    private static async Task<AudioFileStatus> StatusOf(ApiClient client, string uploads)
    {
        return Assert.Single(await client.Get<List<AudioFileDto>>(uploads)).Status;
    }

    private static async Task<(ApiClient Client, string Uploads)> Prepare(TestApplication app)
    {
        var owner = await app.AddUser("owner");
        var project = await app.AddProject(owner);
        return (await app.SignIn(owner.Email!), $"/api/projects/{project.Id}/files");
    }
}
