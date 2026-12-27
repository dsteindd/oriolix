using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Files;

public record DownloadAudioFileQuery(Guid FileId, bool Denoise = false) : IRequest<FileDownload>;

public class DownloadAudioFileQueryHandler(
    ApplicationDbContext context,
    IProjectAccess access,
    IAudioFileStorage storage
) : IRequestHandler<DownloadAudioFileQuery, FileDownload>
{
    public async Task<FileDownload> Handle(DownloadAudioFileQuery request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.View, cancellationToken);

        var file = await context.AudioFiles
            .Where(f => f.Id == request.FileId)
            .Select(f => new { f.Name, f.Format })
            .SingleOrNotFoundAsync("File", request.FileId, cancellationToken);

        var content = storage.OpenAudioFile(request.FileId, file.Format, request.Denoise);

        return new FileDownload(content, file.Format.ToContentType(), file.Name);
    }
}
