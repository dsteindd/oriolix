namespace WebApp.API.Application.Files;

public readonly record struct SpectrogramSize(int Width, int Height);

/// <summary>
///     Serves spectrograms in tiles of a fixed width and the full height. One pixel of a tile averages 2^level columns
///     of the spectrogram, so there is a level for every zoom.
/// </summary>
public interface ISpectrogramImages
{
    const int TileWidth = 512;
    const int MaxLevel = 16;

    Task<SpectrogramSize> GetSizeAsync(string path, CancellationToken cancellationToken);

    /// <summary>A tile as PNG, or null beyond the end of the spectrogram.</summary>
    Task<Stream?> GetTileAsync(string path, int level, int index, CancellationToken cancellationToken);
}
