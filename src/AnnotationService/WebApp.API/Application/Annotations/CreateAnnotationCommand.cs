using WebApp.API.Models.Annotations;

namespace WebApp.API.Application.Annotations;

public record CreateAnnotationCommand(
    Guid FileId,
    List<PolygonPointDto> Points,
    Guid PrimaryLabelId,
    Guid? SecondaryLabelId,
    int Confidence
) : IRequest<Guid>;

public class CreateAnnotationCommandHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access
) : IRequestHandler<CreateAnnotationCommand, Guid>
{
    public async Task<Guid> Handle(CreateAnnotationCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.Contribute, cancellationToken);

        var primaryLabel = await context.CopyLabelAsync(request.PrimaryLabelId, cancellationToken);
        var secondaryLabel = request.SecondaryLabelId is { } secondaryLabelId
            ? await context.CopyLabelAsync(secondaryLabelId, cancellationToken)
            : null;

        var annotation = Annotation.OfFile(
            user.UserId,
            request.FileId,
            primaryLabel,
            secondaryLabel,
            request.Points.Select(p => (p.Time, p.Frequency)),
            request.Confidence);

        context.Annotations.Add(annotation);
        await context.SaveChangesAsync(cancellationToken);
        return annotation.Id;
    }
}
