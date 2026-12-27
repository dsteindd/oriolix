namespace WebApp.API.Infrastructure.Spectrograms;

/// <summary>One byte per pixel, row by row from the top.</summary>
public sealed record GrayscaleImage(byte[] Data, int Width, int Height)
{
    public ReadOnlySpan<byte> Row(int y) => Data.AsSpan(y * Width, Width);

    /// <summary>
    ///     A section of the full height, in which every pixel is the average of the given number of columns. The last
    ///     pixel of the image may stand for fewer. Null if the section starts beyond the end.
    /// </summary>
    public GrayscaleImage? Section(long start, int maxWidth, int columnsPerPixel)
    {
        if (start < 0 || start >= Width) return null;

        var columns = (int)Math.Min((long)maxWidth * columnsPerPixel, Width - start);
        var width = (columns + columnsPerPixel - 1) / columnsPerPixel;
        var data = new byte[width * Height];

        for (var y = 0; y < Height; y++)
        {
            var source = Row(y).Slice((int)start, columns);
            var target = data.AsSpan(y * width, width);

            if (columnsPerPixel == 1) source.CopyTo(target);
            else Shrink(source, target, columnsPerPixel);
        }

        return new GrayscaleImage(data, width, Height);
    }

    private static void Shrink(ReadOnlySpan<byte> source, Span<byte> target, int columnsPerPixel)
    {
        foreach (ref var pixel in target)
        {
            var columns = source[..Math.Min(columnsPerPixel, source.Length)];
            long sum = 0;
            foreach (var value in columns) sum += value;
            pixel = (byte)(sum / columns.Length);
            source = source[columns.Length..];
        }
    }
}
