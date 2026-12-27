namespace WebApp.API.Application.Annotations;

public record DeleteAnnotationCommand(Guid AnnotationId, Guid FileId) : IRequest;

public class DeleteAnnotationCommandHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access
) : IRequestHandler<DeleteAnnotationCommand>
{
    public async Task Handle(DeleteAnnotationCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.Contribute, cancellationToken);

        var annotation = await context.Annotations.SingleOrDefaultAsync(
            a => a.Id == request.AnnotationId && a.FileId == request.FileId,
            cancellationToken);

        // Deleting twice is not an error.
        if (annotation == null) return;

        annotation.EnsureCanBeDeletedBy(user.UserId);
        context.Annotations.Remove(annotation);
        await context.SaveChangesAsync(cancellationToken);
    }
}
