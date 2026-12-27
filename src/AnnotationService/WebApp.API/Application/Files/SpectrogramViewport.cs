namespace WebApp.API.Application.Files;

/// <summary>A visible section of a spectrogram in physical units (seconds and Hertz).</summary>
public sealed record SpectrogramViewport(double MinTime, double MaxTime, double MinFrequency, double MaxFrequency)
{
    /// <summary>
    ///     Maps the viewport to pixels. The time axis of the image is linear, its frequency axis is on the mel scale
    ///     with 0 Hz at the bottom. The result always lies within the image and is at least one pixel in size.
    /// </summary>
    public PixelArea ToPixels(int imageWidth, int imageHeight, double duration, double maxImageFrequency)
    {
        var left = TimeToX(MinTime);
        var right = TimeToX(MaxTime);
        var top = FrequencyToY(MaxFrequency);
        var bottom = FrequencyToY(MinFrequency);

        var x = Math.Clamp(left, 0, imageWidth - 1);
        var y = Math.Clamp(top, 0, imageHeight - 1);

        return new PixelArea(
            x,
            y,
            Math.Clamp(right, x + 1, imageWidth) - x,
            Math.Clamp(bottom, y + 1, imageHeight) - y);

        int TimeToX(double time) => (int)(imageWidth * Math.Clamp(time / duration, 0, 1));

        int FrequencyToY(double frequency)
        {
            var share = ToMel(Math.Clamp(frequency, 0, maxImageFrequency)) / ToMel(maxImageFrequency);
            return (int)Math.Floor(imageHeight * (1 - share));
        }
    }

    private static double ToMel(double frequency) => 2595 * Math.Log10(1 + frequency / 700);
}

public readonly record struct PixelArea(int X, int Y, int Width, int Height);
