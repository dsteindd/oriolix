using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Files;

/// <summary>
///     Without a viewport the whole spectrogram is returned. A long recording has far more columns than a screen, so
///     <paramref name="MaxWidth" /> limits what is sent.
/// </summary>
public record GetSpectrogramImageQuery(Guid FileId, bool Denoise, SpectrogramViewport? Viewport, int? MaxWidth)
    : IRequest<Stream>;

public class GetSpectrogramImageQueryHandler(
    ApplicationDbContext context,
    IProjectAccess access,
    IAudioFileStorage storage,
    ISpectrogramImages images
) : IRequestHandler<GetSpectrogramImageQuery, Stream>
{
    public async Task<Stream> Handle(GetSpectrogramImageQuery request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.View, cancellationToken);

        var file = await context.AudioFiles
            .Where(f => f.Id == request.FileId)
            .Select(f => new { f.IsPreprocessingFinished, f.Duration, f.SampleRate })
            .SingleOrNotFoundAsync("File", request.FileId, cancellationToken);

        if (!file.IsPreprocessingFinished) throw new InvalidCommandException("File has not been preprocessed");

        var path = storage.GetExistingSpectrogramUri(request.FileId, request.Denoise);

        if (request.Viewport is not { } viewport || file is not { Duration: > 0, SampleRate: > 0 })
        {
            return new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, useAsync: true);
        }

        return await images.CropAsync(
            path,
            (width, height) => viewport.ToPixels(width, height, file.Duration.Value, file.SampleRate.Value / 2d),
            request.MaxWidth,
            cancellationToken);
    }
}
