namespace WebApp.API.Application.Classification;

public record GetNetworkModelsQuery : IRequest<List<NetworkModelDto>>;

public record GetNetworkModelQuery(Guid ModelId) : IRequest<NetworkModelDto>;

public class GetNetworkModelsQueryHandler(ApplicationDbContext context, IUserContextAccessor user)
    : IRequestHandler<GetNetworkModelsQuery, List<NetworkModelDto>>,
        IRequestHandler<GetNetworkModelQuery, NetworkModelDto>
{
    public Task<List<NetworkModelDto>> Handle(GetNetworkModelsQuery request, CancellationToken cancellationToken)
    {
        var userId = user.UserId;

        return context.NetworkModels
            .VisibleTo(userId)
            .OrderBy(nm => nm.Name)
            .Select(NetworkModelDto.Projection(userId))
            .ToListAsync(cancellationToken);
    }

    public Task<NetworkModelDto> Handle(GetNetworkModelQuery request, CancellationToken cancellationToken)
    {
        var userId = user.UserId;

        return context.NetworkModels
            .VisibleTo(userId)
            .Where(nm => nm.Id == request.ModelId)
            .Select(NetworkModelDto.Projection(userId))
            .SingleOrNotFoundAsync("Network model", request.ModelId, cancellationToken);
    }
}
