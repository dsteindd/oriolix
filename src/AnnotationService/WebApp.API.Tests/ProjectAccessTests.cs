using System.Net;

namespace WebApp.API.Tests;

public class ProjectAccessTests
{
    [Fact]
    public async Task Only_members_and_admins_can_read()
    {
        await using var app = new TestApplication();
        var owner = await app.AddUser("owner");
        var member = await app.AddUser("member");
        var stranger = await app.AddUser("stranger");
        var project = await app.AddProject(owner, member);
        var file = await app.AddFile(project);

        string[] paths =
        [
            $"/api/projects/{project.Id}",
            $"/api/projects/{project.Id}/files",
            $"/api/projects/{project.Id}/labels",
            $"/api/projects/{project.Id}/files/{file.Id}",
            $"/api/projects/{project.Id}/files/{file.Id}/annotations",
            $"/api/files/{file.Id}/download"
        ];

        await AssertStatus(await app.SignIn(owner.Email!), paths, HttpStatusCode.OK);
        await AssertStatus(await app.SignIn(member.Email!), paths, HttpStatusCode.OK);
        await AssertStatus(await app.SignIn("admin@admin.de", "Admin_1234"), paths, HttpStatusCode.OK);
        await AssertStatus(
            await app.SignIn(stranger.Email!),
            [
                ..paths,
                $"/api/files/{file.Id}/spectrogram/image",
                $"/api/files/{file.Id}/annotations/download",
                $"/api/projects/{project.Id}/annotations/download"
            ],
            HttpStatusCode.Forbidden);
        await AssertStatus(new ApiClient(app.CreateClient()), paths, HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Sharing_gives_access_until_it_is_revoked()
    {
        await using var app = new TestApplication();
        var owner = await app.AddUser("owner");
        var guest = await app.AddUser("guest");
        var project = await app.AddProject(owner);
        var path = $"/api/projects/{project.Id}";

        var ownerClient = await app.SignIn(owner.Email!);
        var guestClient = await app.SignIn(guest.Email!);
        await AssertStatus(guestClient, [path], HttpStatusCode.Forbidden);

        var share = await ownerClient.Send(HttpMethod.Patch, $"{path}/share", new { mail = guest.Email });
        Assert.Equal(HttpStatusCode.NoContent, share.StatusCode);
        await AssertStatus(guestClient, [path], HttpStatusCode.OK);

        var again = await ownerClient.Send(HttpMethod.Patch, $"{path}/share", new { mail = guest.Email });
        Assert.False(again.IsSuccessStatusCode);
        Assert.NotEqual(HttpStatusCode.InternalServerError, again.StatusCode);

        var unshare = await ownerClient.Send(HttpMethod.Patch, $"{path}/unshare", new { userId = guest.Id });
        Assert.Equal(HttpStatusCode.NoContent, unshare.StatusCode);
        await AssertStatus(guestClient, [path], HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Only_the_owner_can_manage()
    {
        await using var app = new TestApplication();
        var owner = await app.AddUser("owner");
        var member = await app.AddUser("member");
        var project = await app.AddProject(owner, member);
        var file = await app.AddFile(project);

        var memberClient = await app.SignIn(member.Email!);
        var ownerClient = await app.SignIn(owner.Email!);

        (HttpMethod, string, object?)[] requests =
        [
            (HttpMethod.Patch, $"/api/projects/{project.Id}/unshare", new { userId = member.Id }),
            (HttpMethod.Delete, $"/api/files/{file.Id}", null),
            (HttpMethod.Delete, $"/api/projects/{project.Id}", null)
        ];

        foreach (var (method, path, body) in requests)
        {
            Assert.Equal(HttpStatusCode.Forbidden, (await memberClient.Send(method, path, body)).StatusCode);
        }

        foreach (var (method, path, body) in requests)
        {
            Assert.Equal(HttpStatusCode.NoContent, (await ownerClient.Send(method, path, body)).StatusCode);
        }

        Assert.False(app.Storage.DoesAudioFileExist(file.Id, file.Format));
    }

    [Fact]
    public async Task The_owner_cannot_be_removed()
    {
        await using var app = new TestApplication();
        var owner = await app.AddUser("owner");
        var project = await app.AddProject(owner);
        var client = await app.SignIn(owner.Email!);

        var response = await client.Send(
            HttpMethod.Patch, $"/api/projects/{project.Id}/unshare", new { userId = owner.Id });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Writes_need_the_antiforgery_token()
    {
        await using var app = new TestApplication();
        var owner = await app.AddUser("owner");
        var project = await app.AddProject(owner);
        var client = await app.SignIn(owner.Email!);
        client.ForgetAntiforgeryToken();

        var response = await client.Send(HttpMethod.Delete, $"/api/projects/{project.Id}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private static async Task AssertStatus(ApiClient client, string[] paths, HttpStatusCode expected)
    {
        foreach (var path in paths)
        {
            var response = await client.Http.GetAsync(path);
            Assert.True(expected == response.StatusCode, $"{path}: {response.StatusCode} instead of {expected}");
        }
    }
}
