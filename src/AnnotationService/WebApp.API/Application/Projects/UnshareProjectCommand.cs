namespace WebApp.API.Application.Projects;

public record UnshareProjectCommand(Guid ProjectId, Guid UserId) : IRequest;

public class UnshareProjectCommandHandler(ApplicationDbContext context, IProjectAccess access)
    : IRequestHandler<UnshareProjectCommand>
{
    public async Task Handle(UnshareProjectCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureProjectAsync(request.ProjectId, ProjectPermission.Manage, cancellationToken);

        var project = await context.Projects
            .Where(p => p.Id == request.ProjectId)
            .SingleOrNotFoundAsync("Project", request.ProjectId, cancellationToken);

        project.Unshare(request.UserId);
        await context.SaveChangesAsync(cancellationToken);
    }
}
