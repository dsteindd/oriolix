namespace WebApp.API.Application.Annotations;

public record ChangeAnnotationConfidenceCommand(Guid FileId, Guid AnnotationId, int NewConfidence) : IRequest;

public class ChangeAnnotationConfidenceCommandHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access
) : IRequestHandler<ChangeAnnotationConfidenceCommand>
{
    public async Task Handle(ChangeAnnotationConfidenceCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.Contribute, cancellationToken);

        var annotation = await context.Annotations
            .Where(a => a.Id == request.AnnotationId && a.FileId == request.FileId)
            .SingleOrNotFoundAsync("Annotation", request.AnnotationId, cancellationToken);

        annotation.ChangeConfidence(request.NewConfidence, user.UserId);
        await context.SaveChangesAsync(cancellationToken);
    }
}
