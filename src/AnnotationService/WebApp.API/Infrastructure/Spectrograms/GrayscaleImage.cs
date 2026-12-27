using WebApp.API.Application.Files;

namespace WebApp.API.Infrastructure.Spectrograms;

/// <summary>One byte per pixel, row by row from the top.</summary>
public sealed record GrayscaleImage(byte[] Data, int Width, int Height)
{
    public ReadOnlySpan<byte> Row(int y) => Data.AsSpan(y * Width, Width);

    /// <summary>Copies a section. Neighbouring columns are averaged where it is wider than the limit.</summary>
    public GrayscaleImage Crop(PixelArea area, int? maxWidth = null)
    {
        var width = Math.Min(area.Width, maxWidth ?? area.Width);
        var data = new byte[width * area.Height];

        for (var y = 0; y < area.Height; y++)
        {
            var source = Row(area.Y + y).Slice(area.X, area.Width);
            var target = data.AsSpan(y * width, width);

            if (width == area.Width) source.CopyTo(target);
            else Shrink(source, target);
        }

        return new GrayscaleImage(data, width, area.Height);
    }

    private static void Shrink(ReadOnlySpan<byte> source, Span<byte> target)
    {
        var start = 0;
        for (var x = 0; x < target.Length; x++)
        {
            var end = (int)((x + 1L) * source.Length / target.Length);
            long sum = 0;
            foreach (var value in source[start..end]) sum += value;
            target[x] = (byte)(sum / (end - start));
            start = end;
        }
    }
}
