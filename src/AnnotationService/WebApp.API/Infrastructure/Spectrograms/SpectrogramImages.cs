using System.Collections.Concurrent;
using Microsoft.Extensions.Caching.Memory;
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
    private readonly MemoryCache _cache = new(new MemoryCacheOptions
    {
        SizeLimit = settings.MaxSizeMegabytes * 1024L * 1024L
    });

    private readonly ConcurrentDictionary<string, Lazy<Task<GrayscaleImage>>> _loading = new();

    public async Task<Stream> CropAsync(
        string path,
        Func<int, int, PixelArea> selectArea,
        int? maxWidth,
        CancellationToken cancellationToken)
    {
        var image = await GetImage(path).WaitAsync(cancellationToken);
        var section = image.Crop(selectArea(image.Width, image.Height), maxWidth);

        var result = new MemoryStream();
        GrayscalePng.Write(result, section);
        result.Position = 0;
        return result;
    }

    public void Dispose() => _cache.Dispose();

    private async Task<GrayscaleImage> GetImage(string path)
    {
        if (_cache.TryGetValue<GrayscaleImage>(path, out var cached)) return cached!;

        // Requests that arrive while an image is being decoded wait for it instead of decoding it again.
        var loading = _loading.GetOrAdd(path, key => new Lazy<Task<GrayscaleImage>>(() => Task.Run(() => Load(key))));
        try
        {
            var image = await loading.Value;
            _cache.Set(path, image, new MemoryCacheEntryOptions
            {
                Size = image.Data.Length,
                SlidingExpiration = settings.SlidingExpiration
            });
            return image;
        }
        finally
        {
            _loading.TryRemove(new KeyValuePair<string, Lazy<Task<GrayscaleImage>>>(path, loading));
        }
    }

    private static GrayscaleImage Load(string path)
    {
        using var file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
        return GrayscalePng.Read(file);
    }
}
