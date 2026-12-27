using System.Linq.Expressions;
using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Files;

public class AudioFileDto
{
    public Guid Id { get; init; }
    public required string Name { get; init; }
    public Guid? OwnerId { get; init; }
    public Guid? ProjectId { get; init; }
    public double? Latitude { get; init; }
    public double? Longitude { get; init; }
    public DateTime UploadedOn { get; init; }
    public DateTime? StartedOn { get; init; }
    public float Duration { get; init; }
    public int SampleRate { get; init; }
    public int NumAnnotations { get; init; }
    public bool IsPreprocessingFinished { get; init; }

    public static readonly Expression<Func<AudioFile, AudioFileDto>> Projection = f => new AudioFileDto
    {
        Id = f.Id,
        Name = f.Name,
        OwnerId = f.OwnerId,
        ProjectId = f.ProjectId,
        Latitude = f.Latitude,
        Longitude = f.Longitude,
        UploadedOn = f.UploadedOn,
        StartedOn = f.StartedOn,
        Duration = f.Duration ?? 0,
        SampleRate = f.SampleRate ?? 0,
        NumAnnotations = f.Annotations.Count,
        IsPreprocessingFinished = f.IsPreprocessingFinished
    };
}
