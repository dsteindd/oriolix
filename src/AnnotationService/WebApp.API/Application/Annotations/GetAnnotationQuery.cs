namespace WebApp.API.Application.Annotations;

public record GetAnnotationQuery(Guid AnnotationId, Guid FileId) : IRequest<AnnotationDto>;

public class GetAnnotationQueryHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access
) : IRequestHandler<GetAnnotationQuery, AnnotationDto>
{
    public async Task<AnnotationDto> Handle(GetAnnotationQuery request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.View, cancellationToken);

        return await context.Annotations
            .Where(a => a.Id == request.AnnotationId && a.FileId == request.FileId)
            .SelectAnnotationDtos(context, user.UserId)
            .SingleOrNotFoundAsync("Annotation", request.AnnotationId, cancellationToken);
    }
}
