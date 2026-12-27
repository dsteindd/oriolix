using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Files;

/// <param name="Width">Columns of the whole spectrogram. They spread evenly over the duration of the file.</param>
/// <param name="Height">Rows, evenly spread over the mel scale from 0 Hz at the bottom to half the sample rate.</param>
public record SpectrogramDto(int Width, int Height, int TileWidth);

public record GetSpectrogramQuery(Guid FileId, bool Denoise) : IRequest<SpectrogramDto>;

public record GetSpectrogramTileQuery(Guid FileId, bool Denoise, int Level, int Index) : IRequest<Stream>;

public class GetSpectrogramQueriesHandler(
    ApplicationDbContext context,
    IProjectAccess access,
    IAudioFileStorage storage,
    ISpectrogramImages images
) : IRequestHandler<GetSpectrogramQuery, SpectrogramDto>, IRequestHandler<GetSpectrogramTileQuery, Stream>
{
    public async Task<SpectrogramDto> Handle(GetSpectrogramQuery request, CancellationToken cancellationToken)
    {
        var path = await GetPath(request.FileId, request.Denoise, cancellationToken);
        var (width, height) = await images.GetSizeAsync(path, cancellationToken);
        return new SpectrogramDto(width, height, ISpectrogramImages.TileWidth);
    }

    public async Task<Stream> Handle(GetSpectrogramTileQuery request, CancellationToken cancellationToken)
    {
        var path = await GetPath(request.FileId, request.Denoise, cancellationToken);
        return await images.GetTileAsync(path, request.Level, request.Index, cancellationToken)
               ?? throw new InvalidCommandException("The spectrogram ends before this tile");
    }

    private async Task<string> GetPath(Guid fileId, bool denoise, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(fileId, ProjectPermission.View, cancellationToken);

        var isReady = await context.AudioFiles
            .Where(f => f.Id == fileId)
            .Select(f => f.IsPreprocessingFinished)
            .SingleAsync(cancellationToken);
        if (!isReady) throw new InvalidCommandException("File has not been preprocessed");

        return storage.GetExistingSpectrogramUri(fileId, denoise);
    }
}
