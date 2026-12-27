namespace WebApp.API.Application.Projects;

public record GetProjectsQuery : IRequest<List<ProjectDTO>>;

public class GetProjectsQueryHandler(ApplicationDbContext context, IUserContextAccessor user)
    : IRequestHandler<GetProjectsQuery, List<ProjectDTO>>
{
    public Task<List<ProjectDTO>> Handle(GetProjectsQuery request, CancellationToken cancellationToken)
    {
        var userId = user.UserId;
        var isAdmin = user.IsAdmin;

        return context.Projects
            .Where(p => isAdmin || p.Members.Any(m => m.UserId == userId))
            .OrderBy(p => p.Name)
            .Select(ProjectDTO.Projection(userId))
            .ToListAsync(cancellationToken);
    }
}
