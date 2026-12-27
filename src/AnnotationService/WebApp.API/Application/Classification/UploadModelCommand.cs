using WebApp.API.Models.Classification;

namespace WebApp.API.Application.Classification;

public record UploadModelCommand(
    string Name,
    string Description,
    bool IsPublic,
    IFormFile ModelFile,
    IFormFile LabelFile,
    int FrameDuration = 2,
    int FrameOverlap = 1
) : IRequest<Guid>;

public class UploadModelCommandHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    INetworkModelStorage storage
) : IRequestHandler<UploadModelCommand, Guid>
{
    public async Task<Guid> Handle(UploadModelCommand request, CancellationToken cancellationToken)
    {
        if (!request.ModelFile.FileName.EndsWith(".h5", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidCommandException("Only .h5 files currently supported");
        }

        var model = NetworkModel.New(
            ModelFormat.H5,
            request.Name,
            request.Description,
            request.FrameDuration,
            request.FrameOverlap,
            await ReadLabels(request.LabelFile, cancellationToken),
            request.IsPublic,
            user.UserId);

        try
        {
            await using (var content = request.ModelFile.OpenReadStream())
            {
                await storage.SaveModelAsync(content, model.Id, model.Format, cancellationToken);
            }

            context.NetworkModels.Add(model);
            await context.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            storage.DeleteModel(model.Id, model.Format);
            throw;
        }

        return model.Id;
    }

    private static async Task<List<string>> ReadLabels(IFormFile labelFile, CancellationToken cancellationToken)
    {
        using var reader = new StreamReader(labelFile.OpenReadStream());
        var labels = new List<string>();
        while (await reader.ReadLineAsync(cancellationToken) is { } line) labels.Add(line);
        return labels;
    }
}
