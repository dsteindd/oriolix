using WebApp.API.Models;

namespace WebApp.API.Application.Users;

public static class UserQueries
{
    /// <summary>Projects users including their role names in a single query.</summary>
    public static IQueryable<UserDto> SelectUserDtos(this IQueryable<ApplicationUser> users, ApplicationDbContext context)
    {
        return users.Select(u => new UserDto(
            u.Id,
            u.Email,
            u.FirstName + " " + u.LastName,
            context.UserRoles
                .Where(ur => ur.UserId == u.Id)
                .Join(context.Roles, ur => ur.RoleId, r => r.Id, (_, r) => r.Name!)
                .ToList()));
    }
}
