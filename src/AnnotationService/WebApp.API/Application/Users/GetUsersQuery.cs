namespace WebApp.API.Application.Users;

public record GetUsersQuery : IRequest<List<UserDto>>;

public class GetUsersQueryHandler(ApplicationDbContext context, IUserContextAccessor user)
    : IRequestHandler<GetUsersQuery, List<UserDto>>
{
    public Task<List<UserDto>> Handle(GetUsersQuery request, CancellationToken cancellationToken)
    {
        var userId = user.UserId;

        return context.Users
            .Where(u => u.Id != userId)
            .OrderBy(u => u.Email)
            .SelectUserDtos(context)
            .ToListAsync(cancellationToken);
    }
}
