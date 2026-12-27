using System.ComponentModel.DataAnnotations;
using WebApp.API.Application.Files;

namespace WebApp.API.Controllers.Models;

public class SpectrogramQueryFilter
{
    public bool Denoise { get; set; }
    public double? MinTime { get; set; }
    public double? MaxTime { get; set; }
    public double? MinFrequency { get; set; }
    public double? MaxFrequency { get; set; }

    /// <summary>The most pixels per row that the client can show.</summary>
    [Range(1, int.MaxValue)]
    public int? MaxWidth { get; set; }

    /// <summary>Null, meaning everything, unless all four limits are given.</summary>
    public SpectrogramViewport? ToViewport()
    {
        return this is
        {
            MinTime: { } minTime,
            MaxTime: { } maxTime,
            MinFrequency: { } minFrequency,
            MaxFrequency: { } maxFrequency
        }
            ? new SpectrogramViewport(minTime, maxTime, minFrequency, maxFrequency)
            : null;
    }
}
