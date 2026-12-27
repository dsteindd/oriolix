namespace WebApp.API.Models.AudioFiles;

/// <summary>The Uris are paths on a volume that the preprocessing worker shares.</summary>
public interface IAudioFileStorage
{
    Task SaveAudioFileAsync(
        Stream audioFile,
        Guid audioFileId,
        AudioFileFormat format,
        CancellationToken cancellationToken);

    /// <summary>Deletes the audio file and everything derived from it.</summary>
    void DeleteAudioFile(Guid audioFileId, AudioFileFormat format);

    /// <summary>Opens the audio file, or its denoised version if that is asked for and exists.</summary>
    Stream OpenAudioFile(Guid audioFileId, AudioFileFormat format, bool denoised);

    string GetAudioFileUri(Guid audioFileId, AudioFileFormat format);
    string GetDenoisedAudioFileUri(Guid audioFileId, AudioFileFormat format);
    string GetSpectrogramUri(Guid audioFileId);
    string GetDenoisedSpectrogramUri(Guid audioFileId);

    /// <summary>The spectrogram, or its denoised version if that is asked for and exists.</summary>
    string GetExistingSpectrogramUri(Guid audioFileId, bool denoised);

    bool DoesAudioFileExist(Guid audioFileId, AudioFileFormat format);
}
