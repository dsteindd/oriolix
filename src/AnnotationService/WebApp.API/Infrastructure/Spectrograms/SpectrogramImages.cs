using System.Collections.Concurrent;
using Microsoft.Extensions.Caching.Memory;
using SkiaSharp;
using WebApp.API.Application.Files;

namespace WebApp.API.Infrastructure.Spectrograms;

public class SpectrogramCacheSettings
{
    /// <summary>Upper bound for the memory that decoded spectrograms may take up.</summary>
    public int MaxSizeMegabytes { get; set; } = 512;

    public TimeSpan SlidingExpiration { get; set; } = TimeSpan.FromMinutes(10);
}

/// <summary>
///     Crops spectrograms. Zooming and panning asks for many sections of the same image in a row, so the decoded
///     pixels are kept for a while, within a fixed memory budget.
/// </summary>
public sealed class SpectrogramImages(SpectrogramCacheSettings settings) : ISpectrogramImages, IDisposable
{
    // Sections are sent once and cached by the browser, so speed matters more than the last few percent of size.
    private static readonly SKPngEncoderOptions EncoderOptions = new(SKPngEncoderFilterFlags.Sub, zLibLevel: 3);

    private readonly MemoryCache _cache = new(new MemoryCacheOptions
    {
        SizeLimit = settings.MaxSizeMegabytes * 1024L * 1024L
    });

    private readonly ConcurrentDictionary<string, Lazy<Task<Pixels>>> _loading = new();

    public async Task<Stream> CropAsync(
        string path,
        Func<int, int, PixelArea> selectArea,
        CancellationToken cancellationToken)
    {
        var pixels = await GetPixels(path).WaitAsync(cancellationToken);
        var area = selectArea(pixels.Width, pixels.Height);

        return EncodeArea(pixels, area);
    }

    public void Dispose() => _cache.Dispose();

    private static unsafe MemoryStream EncodeArea(Pixels pixels, PixelArea area)
    {
        // The section is a window into the decoded image, so nothing has to be copied to crop it.
        fixed (byte* data = pixels.Data)
        {
            var info = new SKImageInfo(area.Width, area.Height, SKColorType.Gray8, SKAlphaType.Opaque);
            using var section = new SKPixmap(
                info,
                (IntPtr)(data + (long)area.Y * pixels.Width + area.X),
                rowBytes: pixels.Width);

            var result = new MemoryStream();
            using (var stream = new SKManagedWStream(result))
            {
                if (!section.Encode(stream, EncoderOptions))
                {
                    throw new InvalidOperationException("The spectrogram section could not be encoded");
                }
            }

            result.Position = 0;
            return result;
        }
    }

    private async Task<Pixels> GetPixels(string path)
    {
        if (_cache.TryGetValue<Pixels>(path, out var cached)) return cached!;

        // Requests that arrive while an image is being decoded wait for it instead of decoding it again.
        var loading = _loading.GetOrAdd(path, key => new Lazy<Task<Pixels>>(() => Load(key)));
        try
        {
            var pixels = await loading.Value;
            _cache.Set(path, pixels, new MemoryCacheEntryOptions
            {
                Size = pixels.Data.Length,
                SlidingExpiration = settings.SlidingExpiration
            });
            return pixels;
        }
        finally
        {
            _loading.TryRemove(new KeyValuePair<string, Lazy<Task<Pixels>>>(path, loading));
        }
    }

    private static Task<Pixels> Load(string path)
    {
        return Task.Run(() =>
        {
            using var codec = SKCodec.Create(path)
                              ?? throw new InvalidOperationException($"{path} is not a readable image");
            using var bitmap = new SKBitmap(
                new SKImageInfo(codec.Info.Width, codec.Info.Height, SKColorType.Gray8, SKAlphaType.Opaque));

            var result = codec.GetPixels(bitmap.Info, bitmap.GetPixels());
            if (result != SKCodecResult.Success)
            {
                throw new InvalidOperationException($"{path} could not be decoded: {result}");
            }

            // Rows may be padded in memory. The cached copy has none.
            var data = new byte[bitmap.Width * bitmap.Height];
            for (var y = 0; y < bitmap.Height; y++)
            {
                bitmap.GetPixelSpan()
                    .Slice(y * bitmap.RowBytes, bitmap.Width)
                    .CopyTo(data.AsSpan(y * bitmap.Width));
            }

            return new Pixels(data, bitmap.Width, bitmap.Height);
        });
    }

    private sealed record Pixels(byte[] Data, int Width, int Height);
}
