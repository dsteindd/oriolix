using System.Net;
using WebApp.API.Application.Files;
using WebApp.API.Infrastructure.Spectrograms;

namespace WebApp.API.Tests;

public class SpectrogramTests
{
    // Uses every filter type and spreads its pixels over two chunks.
    private const string Fixture = "Fixtures/all-filters.png";

    [Fact]
    public async Task Tiles_have_the_pixels_of_the_original()
    {
        var expected = new GrayscaleImage(await File.ReadAllBytesAsync("Fixtures/all-filters.raw"), 300, 120);
        using var images = new SpectrogramImages(new SpectrogramCacheSettings { MaxSizeMegabytes = 1 });

        Assert.Equal(new SpectrogramSize(300, 120), await images.GetSizeAsync(Fixture, CancellationToken.None));

        // The second round is answered from the cache.
        for (var round = 0; round < 2; round++)
        {
            await using var stream = await images.GetTileAsync(Fixture, level: 0, index: 0, CancellationToken.None);
            var tile = GrayscalePng.Read(stream!);
            Assert.Equal((300, 120), (tile.Width, tile.Height));
            Assert.Equal(expected.Data, tile.Data);
        }

        Assert.Null(await images.GetTileAsync(Fixture, level: 0, index: 1, CancellationToken.None));
        Assert.Null(await images.GetTileAsync(Fixture, level: 16, index: int.MaxValue, CancellationToken.None));
    }

    [Fact]
    public void Sections_average_a_fixed_number_of_columns()
    {
        var image = new GrayscaleImage([0, 10, 20, 30, 40, 50, 60, 9, 8], 9, 1);

        Assert.Equal([10, 20, 30], image.Section(1, maxWidth: 3, columnsPerPixel: 1)!.Data);
        Assert.Equal([5, 25], image.Section(0, maxWidth: 2, columnsPerPixel: 2)!.Data);
        // Nothing is left for the second column of the last pixel.
        Assert.Equal([45, 34, 8], image.Section(4, maxWidth: 5, columnsPerPixel: 2)!.Data);
        Assert.Null(image.Section(9, maxWidth: 1, columnsPerPixel: 1));
    }

    [Fact]
    public async Task Tiles_are_only_served_to_members()
    {
        await using var app = new TestApplication();
        var owner = await app.AddUser("owner");
        var stranger = await app.AddUser("stranger");
        var file = await app.AddFile(await app.AddProject(owner));
        File.Copy(Fixture, app.Storage.GetSpectrogramUri(file.Id));
        var spectrogram = $"/api/files/{file.Id}/spectrogram";
        var client = await app.SignIn(owner.Email!);

        Assert.Equal(new SpectrogramDto(300, 120, 512), await client.Get<SpectrogramDto>(spectrogram));
        var tile = await client.Http.GetAsync($"{spectrogram}/tiles/1/0");
        Assert.Equal("image/png", tile.Content.Headers.ContentType!.MediaType);
        Assert.Equal(150, GrayscalePng.Read(await tile.Content.ReadAsStreamAsync()).Width);
        foreach (var missing in new[] { "0/1", "17/0", "0/-1" })
        {
            var response = await client.Http.GetAsync($"{spectrogram}/tiles/{missing}");
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        var strangerClient = await app.SignIn(stranger.Email!);
        Assert.Equal(HttpStatusCode.Forbidden, (await strangerClient.Http.GetAsync(spectrogram)).StatusCode);
        Assert.Equal(
            HttpStatusCode.Forbidden,
            (await strangerClient.Http.GetAsync($"{spectrogram}/tiles/0/0")).StatusCode);
    }

    [Fact]
    public void Very_wide_images_are_supported()
    {
        var image = new GrayscaleImage(new byte[3_000_000 * 2], 3_000_000, 2);
        image.Data[^1] = 200;
        var stream = new MemoryStream();

        GrayscalePng.Write(stream, image);
        stream.Position = 0;

        Assert.Equal(200, GrayscalePng.Read(stream).Row(1)[^1]);
    }
}
