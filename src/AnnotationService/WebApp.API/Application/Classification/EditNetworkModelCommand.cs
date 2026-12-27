namespace WebApp.API.Application.Classification;

public record EditNetworkModelCommand(Guid Id, string Name, string Description, bool IsPublic) : IRequest;

public class EditNetworkModelCommandHandler(ApplicationDbContext context, IUserContextAccessor user)
    : IRequestHandler<EditNetworkModelCommand>
{
    public async Task Handle(EditNetworkModelCommand request, CancellationToken cancellationToken)
    {
        var model = await context.NetworkModels
            .Where(nm => nm.Id == request.Id)
            .SingleOrNotFoundAsync("Network model", request.Id, cancellationToken);

        if (model.CreatorId != user.UserId)
        {
            throw new ForbiddenException("Network models can only be edited by their owner");
        }

        model.Edit(request.Name, request.Description, request.IsPublic);
        await context.SaveChangesAsync(cancellationToken);
    }
}
