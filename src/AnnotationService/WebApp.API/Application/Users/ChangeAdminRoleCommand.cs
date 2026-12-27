using Microsoft.AspNetCore.Identity;
using WebApp.API.Configuration;
using WebApp.API.Models;

namespace WebApp.API.Application.Users;

public record ChangeAdminRoleCommand(Guid UserId, bool ShouldBeAdmin) : IRequest;

public class ChangeAdminRoleCommandHandler(UserManager<ApplicationUser> userManager, IUserContextAccessor userContext)
    : IRequestHandler<ChangeAdminRoleCommand>
{
    public async Task Handle(ChangeAdminRoleCommand request, CancellationToken cancellationToken)
    {
        // Admins cannot lock themselves out.
        if (userContext.UserId == request.UserId) return;

        var user = await userManager.FindByIdAsync(request.UserId.ToString())
                   ?? throw new NotFoundException("User", request.UserId);

        if (await userManager.IsInRoleAsync(user, Roles.Admin) == request.ShouldBeAdmin) return;

        var result = request.ShouldBeAdmin
            ? await userManager.AddToRoleAsync(user, Roles.Admin)
            : await userManager.RemoveFromRoleAsync(user, Roles.Admin);

        if (!result.Succeeded)
        {
            throw new InvalidCommandException(result.Errors.Select(e => e.Description).ToArray());
        }
    }
}
