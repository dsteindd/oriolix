using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Projects;

public record DeleteProjectCommand(Guid ProjectId) : IRequest;

public class DeleteProjectCommandHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access,
    IAudioFileStorage storage
) : IRequestHandler<DeleteProjectCommand>
{
    public async Task Handle(DeleteProjectCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureProjectAsync(request.ProjectId, ProjectPermission.Manage, cancellationToken);

        var project = await context.Projects
            .Include(p => p.Files)
            .Where(p => p.Id == request.ProjectId)
            .SingleOrNotFoundAsync("Project", request.ProjectId, cancellationToken);

        project.EnsureCanBeDeletedBy(user.UserId);
        var files = project.Files.ToList();

        context.AudioFiles.RemoveRange(files);
        context.Projects.Remove(project);
        await context.SaveChangesAsync(cancellationToken);

        // The files go last: a failed save must not leave records that point at deleted audio.
        foreach (var file in files) storage.DeleteAudioFile(file.Id, file.Format);
    }
}
