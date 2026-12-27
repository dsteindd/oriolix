namespace WebApp.API.Application.Projects;

public record EditProjectCommand(
    Guid ProjectId,
    string Name,
    string? Description,
    Guid? PrimaryLabelSetId,
    Guid? SecondaryLabelSetId
) : IRequest;

public class EditProjectCommandHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access
) : IRequestHandler<EditProjectCommand>
{
    public async Task Handle(EditProjectCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureProjectAsync(request.ProjectId, ProjectPermission.Manage, cancellationToken);

        var project = await context.Projects
            .Where(p => p.Id == request.ProjectId)
            .SingleOrNotFoundAsync("Project", request.ProjectId, cancellationToken);

        project.EditProject(
            user.UserId,
            request.Name,
            request.Description,
            request.PrimaryLabelSetId,
            request.SecondaryLabelSetId);

        await context.SaveChangesAsync(cancellationToken);
    }
}
