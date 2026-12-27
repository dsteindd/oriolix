using WebApp.API.Models.Classification;

namespace WebApp.API.Application.Classification;

public record DeleteNetworkModelCommand(Guid Id) : IRequest;

public class DeleteNetworkModelCommandHandler(
    ApplicationDbContext context,
    INetworkModelStorage storage,
    IUserContextAccessor user
) : IRequestHandler<DeleteNetworkModelCommand>
{
    public async Task Handle(DeleteNetworkModelCommand request, CancellationToken cancellationToken)
    {
        var model = await context.NetworkModels
            .Where(nm => nm.Id == request.Id)
            .SingleOrNotFoundAsync("Network model", request.Id, cancellationToken);

        model.EnsureCanBeDeletedBy(user.UserId);

        context.NetworkModels.Remove(model);
        await context.SaveChangesAsync(cancellationToken);
        storage.DeleteModel(model.Id, model.Format);
    }
}
