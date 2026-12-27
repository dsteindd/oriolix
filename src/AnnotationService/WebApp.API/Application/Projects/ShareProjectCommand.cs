using Microsoft.AspNetCore.Identity;
using WebApp.API.Models;

namespace WebApp.API.Application.Projects;

public record ShareProjectCommand(Guid ProjectId, string Mail) : IRequest;

public class ShareProjectCommandHandler(
    ApplicationDbContext context,
    IUserContextAccessor userContext,
    IProjectAccess access,
    UserManager<ApplicationUser> userManager
) : IRequestHandler<ShareProjectCommand>
{
    public async Task Handle(ShareProjectCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureProjectAsync(request.ProjectId, ProjectPermission.Manage, cancellationToken);

        var user = await userManager.FindByEmailAsync(request.Mail)
                   ?? throw new InvalidCommandException($"There is no user with the mail address {request.Mail}");

        var project = await context.Projects
            .Where(p => p.Id == request.ProjectId)
            .SingleOrNotFoundAsync("Project", request.ProjectId, cancellationToken);

        project.AddMember(userContext.UserId, user.Id, user.FullName);
        await context.SaveChangesAsync(cancellationToken);
    }
}
