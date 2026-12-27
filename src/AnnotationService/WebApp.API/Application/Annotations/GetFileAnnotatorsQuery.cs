using WebApp.API.Application.Users;
using WebApp.API.Implementations.Paging;
using WebApp.API.Infrastructure.Search;

namespace WebApp.API.Application.Annotations;

public record GetFileAnnotatorsQuery(
    Guid FileId,
    SearchParameters SearchParameters,
    PageParameters PageParameters
) : IRequest<PagedList<UserDto>>;

public class GetFileAnnotatorsQueryHandler(ApplicationDbContext context, IProjectAccess access)
    : IRequestHandler<GetFileAnnotatorsQuery, PagedList<UserDto>>
{
    public async Task<PagedList<UserDto>> Handle(GetFileAnnotatorsQuery request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.View, cancellationToken);

        // The fuzzy search has no SQL counterpart. A file only has a handful of annotators, so they are ranked here.
        IEnumerable<UserDto> annotators = await context.Users
            .Where(u => context.Annotations.Any(a => a.FileId == request.FileId && a.AnnotatorId == u.Id))
            .OrderBy(u => u.Email)
            .SelectUserDtos(context)
            .ToListAsync(cancellationToken);

        if (request.SearchParameters.SearchQuery is { } searchQuery)
        {
            annotators = SearchFactory
                .GetSearch(request.SearchParameters.SearchType)
                .Search(annotators, searchQuery, [user => user.Mail]);
        }

        return annotators.ToPagedList(request.PageParameters.PageNumber, request.PageParameters.PageSize);
    }
}
