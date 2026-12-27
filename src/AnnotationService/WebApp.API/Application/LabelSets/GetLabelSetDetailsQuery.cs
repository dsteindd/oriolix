namespace WebApp.API.Application.LabelSets;

public record GetLabelSetDetailsQuery(Guid LabelSetId) : IRequest<LabelSetDTO>;

public class GetLabelSetDetailsQueryHandler(ApplicationDbContext context, IUserContextAccessor user)
    : IRequestHandler<GetLabelSetDetailsQuery, LabelSetDTO>
{
    public async Task<LabelSetDTO> Handle(GetLabelSetDetailsQuery request, CancellationToken cancellationToken)
    {
        var userId = user.UserId;

        var labelSet = await context.LabelSets
            .Where(ls => ls.Id == request.LabelSetId)
            .Select(ls => new LabelSetDTO
            {
                Id = ls.Id,
                Name = ls.Name,
                Description = ls.Description,
                IsPublic = ls.IsPublic,
                IsOwner = ls.CreatorId == userId,
                CreatorId = ls.CreatorId,
                NumberOfLabels = ls.Labels.Count,
                Labels = ls.Labels.OrderBy(l => l.Name).Select(l => new LabelDTO(l.Id, l.Name, l.AltName)).ToList()
            })
            .SingleOrNotFoundAsync("Label set", request.LabelSetId, cancellationToken);

        if (!labelSet.IsPublic && !labelSet.IsOwner && !user.IsAdmin)
        {
            throw new ForbiddenException("You are not allowed to access this label set");
        }

        return labelSet;
    }
}
