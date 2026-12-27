using WebApp.API.Models.Projects;

namespace WebApp.API.Application.Projects;

public record CreateProjectCommand(
    string Name,
    string? Description,
    Guid PrimaryLabelSetId,
    Guid? SecondaryLabelSetId
) : IRequest<Guid>;

public class CreateProjectCommandHandler(ApplicationDbContext context, IUserContextAccessor userContext)
    : IRequestHandler<CreateProjectCommand, Guid>
{
    public async Task<Guid> Handle(CreateProjectCommand request, CancellationToken cancellationToken)
    {
        var userId = userContext.UserId;
        var user = await context.Users
            .Where(u => u.Id == userId)
            .SingleOrNotFoundAsync("User", userId, cancellationToken);

        var project = Project.New(userId, user.FullName, request.Name, request.Description);
        project.SetLabelSets(request.PrimaryLabelSetId, request.SecondaryLabelSetId);

        context.Projects.Add(project);
        await context.SaveChangesAsync(cancellationToken);

        return project.Id;
    }
}
