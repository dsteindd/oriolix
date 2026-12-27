namespace WebApp.API.Application.Files;

public interface ISpectrogramImages
{
    /// <summary>
    ///     Writes the area of a grayscale spectrogram that <paramref name="selectArea" /> picks from its width and
    ///     height as a PNG.
    /// </summary>
    Task<Stream> CropAsync(string path, Func<int, int, PixelArea> selectArea, int? maxWidth, CancellationToken cancellationToken);
}
