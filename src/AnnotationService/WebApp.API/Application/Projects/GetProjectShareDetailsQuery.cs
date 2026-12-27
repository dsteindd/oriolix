namespace WebApp.API.Application.Projects;

public record ProjectShareDetailsDTO(Guid UserId, string UserName, string Email);

public record GetProjectShareDetailsQuery(Guid ProjectId) : IRequest<List<ProjectShareDetailsDTO>>;

public class GetProjectShareDetailsQueryHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access
) : IRequestHandler<GetProjectShareDetailsQuery, List<ProjectShareDetailsDTO>>
{
    public async Task<List<ProjectShareDetailsDTO>> Handle(
        GetProjectShareDetailsQuery request,
        CancellationToken cancellationToken)
    {
        await access.EnsureProjectAsync(request.ProjectId, ProjectPermission.Manage, cancellationToken);

        var userId = user.UserId;

        return await context.Projects
            .Where(p => p.Id == request.ProjectId)
            .SelectMany(p => p.Members)
            .Where(m => m.UserId != userId)
            .Join(context.Users, m => m.UserId, u => u.Id, (m, u) => new { m.UserId, m.UserName, u.Email })
            .OrderBy(m => m.UserName)
            .Select(m => new ProjectShareDetailsDTO(m.UserId, m.UserName, m.Email!))
            .ToListAsync(cancellationToken);
    }
}
