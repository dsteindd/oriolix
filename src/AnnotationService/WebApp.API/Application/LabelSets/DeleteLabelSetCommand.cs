namespace WebApp.API.Application.LabelSets;

public record DeleteLabelSetCommand(Guid LabelSetId) : IRequest;

public class DeleteLabelSetCommandHandler(ApplicationDbContext context, IUserContextAccessor user)
    : IRequestHandler<DeleteLabelSetCommand>
{
    public async Task Handle(DeleteLabelSetCommand request, CancellationToken cancellationToken)
    {
        var labelSet = await context.LabelSets
            .Where(ls => ls.Id == request.LabelSetId)
            .SingleOrNotFoundAsync("Label set", request.LabelSetId, cancellationToken);

        labelSet.Delete(user.UserId);
        context.LabelSets.Remove(labelSet);
        await context.SaveChangesAsync(cancellationToken);
    }
}
