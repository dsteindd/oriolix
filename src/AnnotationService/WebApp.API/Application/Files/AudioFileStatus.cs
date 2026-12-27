using System.Linq.Expressions;
using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Files;

public enum AudioFileStatus
{
    Processing,

    /// <summary>Processing should be finished by now. Either the worker is busy or its answer got lost.</summary>
    Overdue,
    Failed,
    Ready
}

public class PreprocessingSettings
{
    /// <summary>Includes the time that a file waits for others. After it, processing can be started again.</summary>
    public TimeSpan OverdueAfter { get; set; } = TimeSpan.FromHours(1);

    public DateTime OverdueBefore => DateTime.UtcNow - OverdueAfter;
}

public static class AudioFileQueries
{
    public static Expression<Func<AudioFile, bool>> IsOverdue(DateTime overdueBefore)
    {
        return f => !f.IsPreprocessingFinished
                    && !f.HasPreprocessingFailed
                    && f.PreprocessingRequestedOn < overdueBefore;
    }
}
