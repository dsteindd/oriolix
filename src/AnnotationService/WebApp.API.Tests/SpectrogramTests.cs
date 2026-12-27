using WebApp.API.Application.Files;
using WebApp.API.Infrastructure.Spectrograms;

namespace WebApp.API.Tests;

public class SpectrogramTests
{
    private const int Width = 1000;
    private const int Height = 128;
    private const double Duration = 10;
    private const double MaxFrequency = 22050;

    [Fact]
    public void The_full_range_covers_the_image()
    {
        Assert.Equal(new PixelArea(0, 0, Width, Height), ToPixels(new(0, Duration, 0, MaxFrequency)));
    }

    [Fact]
    public void Frequencies_follow_the_mel_scale()
    {
        // 1000 Hz lies at 25.3% of the mel range up to 22050 Hz.
        var area = ToPixels(new(2, 5, 0, 1000));

        Assert.Equal(new PixelArea(200, 95, 300, 33), area);
    }

    [Theory]
    [InlineData(-5, 20, -100, 99999)]
    [InlineData(10, 10, 22050, 22050)]
    [InlineData(5, 2, 1000, 500)]
    [InlineData(50, 60, 0, 0)]
    public void Any_viewport_ends_up_inside_the_image(double minTime, double maxTime, double minFreq, double maxFreq)
    {
        var area = ToPixels(new(minTime, maxTime, minFreq, maxFreq));

        Assert.True(area is { X: >= 0, Y: >= 0, Width: >= 1, Height: >= 1 });
        Assert.True(area.X + area.Width <= Width && area.Y + area.Height <= Height);
    }

    [Fact]
    public async Task Sections_have_the_pixels_of_the_original()
    {
        // The image uses every filter type and spreads its pixels over two chunks.
        var expected = new GrayscaleImage(await File.ReadAllBytesAsync("Fixtures/all-filters.raw"), 300, 120);
        using var images = new SpectrogramImages(new SpectrogramCacheSettings { MaxSizeMegabytes = 1 });

        // The second round is answered from the cache.
        for (var round = 0; round < 2; round++)
        {
            await using var stream = await images.CropAsync(
                "Fixtures/all-filters.png", (_, _) => new(7, 3, 211, 105), maxWidth: null, CancellationToken.None);
            var section = GrayscalePng.Read(stream);

            Assert.Equal((211, 105), (section.Width, section.Height));
            for (var y = 0; y < section.Height; y++)
            {
                Assert.Equal(expected.Row(y + 3).Slice(7, 211), section.Row(y));
            }
        }
    }

    [Fact]
    public void Sections_wider_than_the_screen_are_averaged()
    {
        var image = new GrayscaleImage([0, 10, 20, 30, 40, 50, 60, 9], 8, 1);

        Assert.Equal([15, 35, 55], image.Crop(new(1, 0, 6, 1), maxWidth: 3).Data);
        Assert.Equal([10, 20, 30], image.Crop(new(1, 0, 3, 1), maxWidth: 5).Data);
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

    private static PixelArea ToPixels(SpectrogramViewport viewport)
    {
        return viewport.ToPixels(Width, Height, Duration, MaxFrequency);
    }
}
