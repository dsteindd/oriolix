using WebApp.API.Models.Annotations;

namespace WebApp.API.Application.Annotations;

public record CreateAnnotationCommand(
    Guid FileId,
    List<PolygonPointDto> Points,
    Guid PrimaryLabelId,
    Guid? SecondaryLabelId,
    int Confidence
) : IRequest;

public class CreateAnnotationCommandHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access
) : IRequestHandler<CreateAnnotationCommand>
{
    public async Task Handle(CreateAnnotationCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.Contribute, cancellationToken);

        var primaryLabel = await GetLabel(request.PrimaryLabelId, cancellationToken);
        var secondaryLabel = request.SecondaryLabelId is { } secondaryLabelId
            ? await GetLabel(secondaryLabelId, cancellationToken)
            : null;

        context.Annotations.Add(Annotation.OfFile(
            user.UserId,
            request.FileId,
            primaryLabel,
            secondaryLabel,
            request.Points.Select(p => (p.Time, p.Frequency)),
            request.Confidence));

        await context.SaveChangesAsync(cancellationToken);
    }

    private async Task<AnnotationLabel> GetLabel(Guid labelId, CancellationToken cancellationToken)
    {
        var label = await context.Labels
            .Where(l => l.Id == labelId)
            .Select(l => new { l.Name, l.AltName })
            .SingleOrNotFoundAsync("Label", labelId, cancellationToken);

        return AnnotationLabel.New(label.Name, label.AltName);
    }
}
