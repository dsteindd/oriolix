namespace WebApp.API.Application.Annotations;

public record GetFileAnnotationsQuery(Guid FileId) : IRequest<List<AnnotationDto>>;

public class GetFileAnnotationsQueryHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access
) : IRequestHandler<GetFileAnnotationsQuery, List<AnnotationDto>>
{
    public async Task<List<AnnotationDto>> Handle(
        GetFileAnnotationsQuery request,
        CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.View, cancellationToken);

        return await context.Annotations
            .Where(a => a.FileId == request.FileId)
            .OrderBy(a => a.CreatedAt)
            .SelectAnnotationDtos(context, user.UserId)
            .ToListAsync(cancellationToken);
    }
}
