using WebApp.API.EventBus;
using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Files.IntegrationEvents;

/// <summary>Asks the worker to preprocess a file.</summary>
public record FileUploadedIntegrationEvent(
    Guid FileId,
    string FileName,
    string SpecFileName,
    string DenoiseFileName,
    string SpecDenoiseFileName
) : IntegrationEvent
{
    public static FileUploadedIntegrationEvent For(AudioFile file, IAudioFileStorage storage)
    {
        return new FileUploadedIntegrationEvent(
            file.Id,
            storage.GetAudioFileUri(file.Id, file.Format),
            storage.GetSpectrogramUri(file.Id),
            storage.GetDenoisedAudioFileUri(file.Id, file.Format),
            storage.GetDenoisedSpectrogramUri(file.Id));
    }
}
