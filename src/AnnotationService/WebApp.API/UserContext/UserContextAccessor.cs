using System.Security.Claims;
using WebApp.API.Configuration;

namespace WebApp.API.UserContext;

public class UserContextAccessor(IHttpContextAccessor httpContextAccessor) : IUserContextAccessor
{
    private ClaimsPrincipal? User => httpContextAccessor.HttpContext?.User;

    public Guid UserId => Guid.TryParse(User?.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
        ? id
        : throw new InvalidOperationException("There is no signed in user");

    public bool IsAdmin => User?.IsInRole(Roles.Admin) ?? false;
}
