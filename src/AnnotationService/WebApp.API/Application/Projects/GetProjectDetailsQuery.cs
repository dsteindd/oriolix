namespace WebApp.API.Application.Projects;

public record GetProjectDetailsQuery(Guid ProjectId) : IRequest<ProjectDTO>;

public class GetProjectDetailsQueryHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access
) : IRequestHandler<GetProjectDetailsQuery, ProjectDTO>
{
    public async Task<ProjectDTO> Handle(GetProjectDetailsQuery request, CancellationToken cancellationToken)
    {
        await access.EnsureProjectAsync(request.ProjectId, ProjectPermission.View, cancellationToken);

        return await context.Projects
            .Where(p => p.Id == request.ProjectId)
            .Select(ProjectDTO.Projection(user.UserId))
            .SingleOrNotFoundAsync("Project", request.ProjectId, cancellationToken);
    }
}
