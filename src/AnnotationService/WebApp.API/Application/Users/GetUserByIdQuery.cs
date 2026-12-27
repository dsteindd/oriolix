namespace WebApp.API.Application.Users;

public record GetUserByIdQuery(Guid Id) : IRequest<UserDto>;

public class GetUserByIdQueryHandler(ApplicationDbContext context) : IRequestHandler<GetUserByIdQuery, UserDto>
{
    public Task<UserDto> Handle(GetUserByIdQuery request, CancellationToken cancellationToken)
    {
        return context.Users
            .Where(u => u.Id == request.Id)
            .SelectUserDtos(context)
            .SingleOrNotFoundAsync("User", request.Id, cancellationToken);
    }
}
