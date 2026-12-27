namespace WebApp.API.Application.LabelSets;

public record GetLabelSetsQuery : IRequest<List<LabelSetSummaryDTO>>;

public class GetLabelSetsQueryHandler(ApplicationDbContext context, IUserContextAccessor user)
    : IRequestHandler<GetLabelSetsQuery, List<LabelSetSummaryDTO>>
{
    public Task<List<LabelSetSummaryDTO>> Handle(GetLabelSetsQuery request, CancellationToken cancellationToken)
    {
        var userId = user.UserId;

        return context.LabelSets
            .Where(ls => ls.IsPublic || ls.CreatorId == userId)
            .OrderBy(ls => ls.Name)
            .Select(LabelSetSummaryDTO.Projection(userId))
            .ToListAsync(cancellationToken);
    }
}
