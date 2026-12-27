using SkiaSharp;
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
        var path = Path.GetTempFileName();
        try
        {
            using (var original = new SKBitmap(new SKImageInfo(50, 20, SKColorType.Gray8, SKAlphaType.Opaque)))
            {
                for (var y = 0; y < 20; y++)
                {
                    for (var x = 0; x < 50; x++) original.SetPixel(x, y, Gray(x, y));
                }

                await using var file = File.Create(path);
                original.Encode(file, SKEncodedImageFormat.Png, 100);
            }

            using var images = new SpectrogramImages(new SpectrogramCacheSettings { MaxSizeMegabytes = 1 });

            // The second round is answered from the cache.
            for (var round = 0; round < 2; round++)
            {
                await using var stream = await images.CropAsync(path, (_, _) => new(7, 3, 11, 5), default);
                using var section = SKBitmap.Decode(stream);

                Assert.Equal((11, 5), (section.Width, section.Height));
                for (var y = 0; y < 5; y++)
                {
                    for (var x = 0; x < 11; x++) Assert.Equal(Gray(x + 7, y + 3), section.GetPixel(x, y));
                }
            }
        }
        finally
        {
            File.Delete(path);
        }

        static SKColor Gray(int x, int y)
        {
            var value = (byte)(x + y * 5);
            return new SKColor(value, value, value);
        }
    }

    private static PixelArea ToPixels(SpectrogramViewport viewport)
    {
        return viewport.ToPixels(Width, Height, Duration, MaxFrequency);
    }
}
