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
///     Cuts spectrograms into tiles. Many tiles of the same image are asked for in a row, so the decoded pixels are
///     kept for a while, within a fixed memory budget.
/// </summary>
public sealed class SpectrogramImages(SpectrogramCacheSettings settings) : ISpectrogramImages, IDisposable
{
    private readonly MemoryCache _cache = new(new MemoryCacheOptions
    {
        SizeLimit = settings.MaxSizeMegabytes * 1024L * 1024L
    });

    private readonly ConcurrentDictionary<(string Path, DateTime WrittenOn), Lazy<Task<GrayscaleImage>>> _loading = new();

    public async Task<SpectrogramSize> GetSizeAsync(string path, CancellationToken cancellationToken)
    {
        await using var file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
        return await GrayscalePng.ReadSizeAsync(file, cancellationToken);
    }

    public async Task<Stream?> GetTileAsync(string path, int level, int index, CancellationToken cancellationToken)
    {
        var image = await GetImage(path).WaitAsync(cancellationToken);
        var start = ((long)index * ISpectrogramImages.TileWidth) << level;
        if (image.Section(start, ISpectrogramImages.TileWidth, 1 << level) is not { } tile) return null;

        var result = new MemoryStream();
        GrayscalePng.Write(result, tile);
        result.Position = 0;
        return result;
    }

    public void Dispose() => _cache.Dispose();

    private async Task<GrayscaleImage> GetImage(string path)
    {
        // The worker can replace an image.
        var key = (path, File.GetLastWriteTimeUtc(path));
        if (_cache.TryGetValue<GrayscaleImage>(key, out var cached)) return cached!;

        // Requests that arrive while an image is being decoded wait for it instead of decoding it again.
        var loading = _loading.GetOrAdd(key, _ => new Lazy<Task<GrayscaleImage>>(() => Task.Run(() => Load(path))));
        try
        {
            var image = await loading.Value;
            _cache.Set(key, image, new MemoryCacheEntryOptions
            {
                Size = image.Data.Length,
                SlidingExpiration = settings.SlidingExpiration
            });
            return image;
        }
        finally
        {
            _loading.TryRemove(KeyValuePair.Create(key, loading));
        }
    }

    private static GrayscaleImage Load(string path)
    {
        using var file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
        return GrayscalePng.Read(file);
    }
}
