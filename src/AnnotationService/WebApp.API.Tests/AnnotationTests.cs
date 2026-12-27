using System.IO.Compression;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using WebApp.API.Application.Annotations;
using WebApp.API.Application.Files;
using WebApp.API.Controllers.Models;

namespace WebApp.API.Tests;

public class AnnotationTests
{
    [Fact]
    public async Task Annotations_can_be_created_read_changed_and_deleted()
    {
        await using var app = new TestApplication();
        var owner = await app.AddUser("owner");
        var member = await app.AddUser("member");
        var project = await app.AddProject(owner, member);
        var file = await app.AddFile(project);
        var ownerClient = await app.SignIn(owner.Email!);
        var memberClient = await app.SignIn(member.Email!);
        var annotations = $"/api/files/{file.Id}/annotations";
        var list = $"/api/projects/{project.Id}/files/{file.Id}/annotations";

        var created = await memberClient.Send(HttpMethod.Post, annotations, await NewAnnotation(app));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        var annotation = Assert.Single(await ownerClient.Get<List<AnnotationDto>>(list));
        Assert.Equal("member Test", annotation.AnnotatorFullName);
        Assert.Equal("Song", annotation.PrimaryLabel.Name);
        Assert.Null(annotation.SecondaryLabel);
        Assert.Equal([3, 1, 2], annotation.Points.Select(p => p.Time));
        Assert.False(annotation.IsOwned);
        Assert.True(Assert.Single(await memberClient.Get<List<AnnotationDto>>(list)).IsOwned);

        var files = await ownerClient.Get<List<AudioFileDto>>($"/api/projects/{project.Id}/files");
        Assert.Equal(1, Assert.Single(files).NumAnnotations);

        var confidence = $"{annotations}/{annotation.Id}/confidence";
        Assert.Equal(
            HttpStatusCode.Conflict,
            (await ownerClient.Send(HttpMethod.Patch, confidence, new { confidence = 2 })).StatusCode);
        Assert.Equal(
            HttpStatusCode.Conflict,
            (await memberClient.Send(HttpMethod.Patch, confidence, new { confidence = 6 })).StatusCode);
        Assert.Equal(
            HttpStatusCode.NoContent,
            (await memberClient.Send(HttpMethod.Patch, confidence, new { confidence = 2 })).StatusCode);
        Assert.Equal(2, Assert.Single(await ownerClient.Get<List<AnnotationDto>>(list)).Confidence);

        Assert.Equal(
            HttpStatusCode.Conflict,
            (await ownerClient.Send(HttpMethod.Delete, $"{annotations}/{annotation.Id}")).StatusCode);
        Assert.Equal(
            HttpStatusCode.NoContent,
            (await memberClient.Send(HttpMethod.Delete, $"{annotations}/{annotation.Id}")).StatusCode);
        Assert.Empty(await ownerClient.Get<List<AnnotationDto>>(list));
    }

    [Fact]
    public async Task Their_creator_can_edit_annotations()
    {
        await using var app = new TestApplication();
        var owner = await app.AddUser("owner");
        var member = await app.AddUser("member");
        var project = await app.AddProject(owner, member);
        var file = await app.AddFile(project);
        var client = await app.SignIn(member.Email!);
        var list = $"/api/projects/{project.Id}/files/{file.Id}/annotations";
        var created = await client.Send(
            HttpMethod.Post, $"/api/files/{file.Id}/annotations", await NewAnnotation(app));
        var id = (await created.Content.ReadFromJsonAsync<IdResult>())!.Id;
        var path = $"/api/files/{file.Id}/annotations/{id}";
        var call = await app.Database(context =>
            context.Labels.Where(l => l.Name == "Call").Select(l => l.Id).FirstAsync());
        async Task<AnnotationDto> Edit(object change)
        {
            Assert.Equal(HttpStatusCode.NoContent, (await client.Send(HttpMethod.Patch, path, change)).StatusCode);
            return Assert.Single(await client.Get<List<AnnotationDto>>(list));
        }

        var moved = await Edit(new { points = new[] { new { time = 7d, frequency = 1d }, new { time = 5d, frequency = 2d } } });
        Assert.Equal([new(7, 1), new(5, 2)], moved.Points);
        Assert.Equal("Song", moved.PrimaryLabel.Name);
        Assert.Equal(id, moved.Id);

        var labelled = await Edit(new { primaryLabelId = call, secondaryLabelId = call, confidence = 2 });
        Assert.Equal(("Call", "Call", 2), (labelled.PrimaryLabel.Name, labelled.SecondaryLabel!.Name, labelled.Confidence));
        Assert.Equal(moved.Points, labelled.Points);

        Assert.Null((await Edit(new { removeSecondaryLabel = true })).SecondaryLabel);

        Assert.Equal(
            HttpStatusCode.BadRequest,
            (await client.Send(HttpMethod.Patch, path, new { points = Array.Empty<object>() })).StatusCode);
        var ownerClient = await app.SignIn(owner.Email!);
        Assert.Equal(
            HttpStatusCode.Conflict,
            (await ownerClient.Send(HttpMethod.Patch, path, new { confidence = 1 })).StatusCode);
    }

    [Fact]
    public async Task Exports_contain_the_annotated_files()
    {
        await using var app = new TestApplication();
        var owner = await app.AddUser("owner");
        var project = await app.AddProject(owner);
        var client = await app.SignIn(owner.Email!);
        var first = await app.AddFile(project, "same.name.wav");
        var second = await app.AddFile(project, "same.name.wav");
        await app.AddFile(project, "silent.wav");

        Assert.Equal(
            HttpStatusCode.NoContent,
            (await client.Http.GetAsync($"/api/projects/{project.Id}/annotations/download")).StatusCode);

        foreach (var file in new[] { first, second })
        {
            await client.Send(HttpMethod.Post, $"/api/files/{file.Id}/annotations", await NewAnnotation(app));
        }

        var projectZip = await Download(client, $"/api/projects/{project.Id}/annotations/download");
        Assert.Equal(2, projectZip.Entries.Count);
        Assert.Equal(2, projectZip.Entries.Select(e => e.FullName).Distinct().Count());

        var fileZip = await Download(client, $"/api/files/{first.Id}/annotations/download");
        Assert.Equal(["annotations.json", "same.name.wav"], fileZip.Entries.Select(e => e.FullName).Order());

        var json = await JsonSerializer.DeserializeAsync<JsonElement>(fileZip.GetEntry("annotations.json")!.Open());
        Assert.Equal("Song", json[0].GetProperty("Primary").GetProperty("Name").GetString());
        Assert.Equal("owner Test", json[0].GetProperty("AnnotatorName").GetString());
        Assert.Equal(3, json[0].GetProperty("Times").GetArrayLength());
    }

    private static async Task<object> NewAnnotation(TestApplication app) => new
    {
        primaryLabelId = await app.AnyLabelId(),
        points = new[]
        {
            new { time = 3d, frequency = 10d }, new { time = 1d, frequency = 20d }, new { time = 2d, frequency = 30d }
        }
    };

    private static async Task<ZipArchive> Download(ApiClient client, string path)
    {
        return new ZipArchive(new MemoryStream(await client.Http.GetByteArrayAsync(path)));
    }
}
