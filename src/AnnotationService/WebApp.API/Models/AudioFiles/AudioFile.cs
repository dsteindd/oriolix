using WebApp.API.Common;
using WebApp.API.Models.Annotations;
using WebApp.API.Models.AudioFiles.Rules;

namespace WebApp.API.Models.AudioFiles;

public class AudioFile : BaseEntity
{
    private AudioFile()
    {
        // Only EF
    }

    private AudioFile(
        Guid ownerId,
        Guid projectId,
        string name,
        double? latitude,
        double? longitude,
        DateTime? startedOn)
    {
        var format = AudioFileFormatExtensions.FromFileName(name);
        CheckRule(new AudioFileFormatMustBeSupportedRule(format));

        OwnerId = ownerId;
        ProjectId = projectId;
        Name = name;
        Format = format!.Value;
        Latitude = latitude;
        Longitude = longitude;
        StartedOn = startedOn;
        UploadedOn = DateTime.UtcNow;
        PreprocessingRequestedOn = UploadedOn;
    }

    public string Name { get; } = null!;
    public Guid? OwnerId { get; }
    public Guid? ProjectId { get; }
    public double? Latitude { get; }
    public double? Longitude { get; }
    public DateTime UploadedOn { get; }
    public DateTime? StartedOn { get; }
    public float? Duration { get; private set; }
    public int? SampleRate { get; private set; }
    public List<Annotation> Annotations { get; } = [];
    public bool IsPreprocessingFinished { get; private set; }
    public bool HasPreprocessingFailed { get; private set; }
    public DateTime PreprocessingRequestedOn { get; private set; }
    public AudioFileFormat Format { get; }

    public static AudioFile New(
        Guid ownerId,
        Guid projectId,
        string name,
        double? latitude = null,
        double? longitude = null,
        DateTime? startedOn = null)
    {
        return new AudioFile(ownerId, projectId, name, latitude, longitude, startedOn);
    }

    public void FinishPreProcessing(float duration, int sampleRate)
    {
        Duration = duration;
        SampleRate = sampleRate;
        IsPreprocessingFinished = true;
        HasPreprocessingFailed = false;
    }

    /// <summary>Requests may be repeated. Once one of them has succeeded, a failure of another does not matter.</summary>
    public void FailPreprocessing()
    {
        if (!IsPreprocessingFinished) HasPreprocessingFailed = true;
    }

    public void RestartPreprocessing()
    {
        HasPreprocessingFailed = false;
        PreprocessingRequestedOn = DateTime.UtcNow;
    }
}
