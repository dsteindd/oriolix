using WebApp.API.Infrastructure.FileSystem;
using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Infrastructure.AudioFileStorage;

public class FileSystemAudioFileStorage : IAudioFileStorage
{
    private const string DenoisedSuffix = "_denoised";
    private const string ImageExtension = ".png";

    private readonly string _basePath;

    public FileSystemAudioFileStorage(FileSystemSettings settings, IWebHostEnvironment environment)
    {
        _basePath = Path.Join(environment.ContentRootPath, settings.PathPrefix);
        Directory.CreateDirectory(_basePath);
    }

    public async Task SaveAudioFileAsync(
        Stream audioFile,
        Guid audioFileId,
        AudioFileFormat format,
        CancellationToken cancellationToken)
    {
        await using var fileStream = File.Create(GetAudioFileUri(audioFileId, format));
        await audioFile.CopyToAsync(fileStream, cancellationToken);
    }

    public void DeleteAudioFile(Guid audioFileId, AudioFileFormat format)
    {
        // Deleting a file that does not exist is not an error.
        File.Delete(GetAudioFileUri(audioFileId, format));
        File.Delete(GetSpectrogramUri(audioFileId));
        File.Delete(GetDenoisedAudioFileUri(audioFileId, format));
        File.Delete(GetDenoisedSpectrogramUri(audioFileId));
    }

    public Stream OpenAudioFile(Guid audioFileId, AudioFileFormat format, bool denoised)
    {
        var path = PreferDenoised(
            denoised,
            GetDenoisedAudioFileUri(audioFileId, format),
            GetAudioFileUri(audioFileId, format));

        return new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, useAsync: true);
    }

    public string GetAudioFileUri(Guid audioFileId, AudioFileFormat format)
    {
        return GetPath($"{audioFileId}{format.ToExtension()}");
    }

    public string GetDenoisedAudioFileUri(Guid audioFileId, AudioFileFormat format)
    {
        return GetPath($"{audioFileId}{DenoisedSuffix}{format.ToExtension()}");
    }

    public string GetSpectrogramUri(Guid audioFileId)
    {
        return GetPath($"{audioFileId}{ImageExtension}");
    }

    public string GetDenoisedSpectrogramUri(Guid audioFileId)
    {
        return GetPath($"{audioFileId}{DenoisedSuffix}{ImageExtension}");
    }

    public string GetExistingSpectrogramUri(Guid audioFileId, bool denoised)
    {
        return PreferDenoised(denoised, GetDenoisedSpectrogramUri(audioFileId), GetSpectrogramUri(audioFileId));
    }

    public bool DoesAudioFileExist(Guid audioFileId, AudioFileFormat format)
    {
        return File.Exists(GetAudioFileUri(audioFileId, format));
    }

    private string GetPath(string fileName) => Path.Join(_basePath, fileName);

    /// <summary>The worker does not produce denoised versions of every file, so the original is the fallback.</summary>
    private static string PreferDenoised(bool denoised, string denoisedPath, string originalPath)
    {
        return denoised && File.Exists(denoisedPath) ? denoisedPath : originalPath;
    }
}
