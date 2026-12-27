namespace WebApp.API.Application.Annotations;

/// <summary>Everything that is null stays as it is.</summary>
public record EditAnnotationCommand(
    Guid FileId,
    Guid AnnotationId,
    List<PolygonPointDto>? Points,
    Guid? PrimaryLabelId,
    Guid? SecondaryLabelId,
    bool RemoveSecondaryLabel,
    int? Confidence
) : IRequest;

public class EditAnnotationCommandHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access
) : IRequestHandler<EditAnnotationCommand>
{
    public async Task Handle(EditAnnotationCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.Contribute, cancellationToken);

        var annotation = await context.Annotations
            .Where(a => a.Id == request.AnnotationId && a.FileId == request.FileId)
            .SingleOrNotFoundAsync("Annotation", request.AnnotationId, cancellationToken);

        annotation.EnsureCanBeChangedBy(user.UserId);

        if (request.Points != null) annotation.SetPoints(request.Points.Select(p => (p.Time, p.Frequency)));
        if (request.Confidence is { } confidence) annotation.ChangeConfidence(confidence, user.UserId);
        if (request.PrimaryLabelId is { } primaryId)
        {
            annotation.SetPrimaryLabel(await context.CopyLabelAsync(primaryId, cancellationToken));
        }

        if (request.RemoveSecondaryLabel)
        {
            annotation.SetSecondaryLabel(null);
        }
        else if (request.SecondaryLabelId is { } secondaryId)
        {
            annotation.SetSecondaryLabel(await context.CopyLabelAsync(secondaryId, cancellationToken));
        }

        await context.SaveChangesAsync(cancellationToken);
    }
}
