using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Files;

public record DeleteAudioFileCommand(Guid FileId) : IRequest;

public class DeleteAudioFileCommandHandler(
    ApplicationDbContext context,
    IProjectAccess access,
    IAudioFileStorage storage
) : IRequestHandler<DeleteAudioFileCommand>
{
    public async Task Handle(DeleteAudioFileCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.Manage, cancellationToken);

        var file = await context.AudioFiles
            .Where(f => f.Id == request.FileId)
            .SingleOrNotFoundAsync("File", request.FileId, cancellationToken);

        context.AudioFiles.Remove(file);
        await context.SaveChangesAsync(cancellationToken);
        storage.DeleteAudioFile(file.Id, file.Format);
    }
}
