using WebApp.API.Models.LabelSets;

namespace WebApp.API.Application.LabelSets;

public record CreateLabelSetCommand(
    string Name,
    string Description,
    bool IsPublic,
    List<string> LabelNames,
    List<string>? LabelAltNames
) : IRequest<Guid>;

public class CreateLabelSetCommandHandler(ApplicationDbContext context, IUserContextAccessor user)
    : IRequestHandler<CreateLabelSetCommand, Guid>
{
    public async Task<Guid> Handle(CreateLabelSetCommand request, CancellationToken cancellationToken)
    {
        var labelSet = LabelSet.New(request.Name, request.Description, request.IsPublic, user.UserId);

        foreach (var (index, name) in request.LabelNames.Index())
        {
            var altName = request.LabelAltNames?.ElementAtOrDefault(index);
            labelSet.AddLabel(name, string.IsNullOrEmpty(altName) ? null : altName);
        }

        context.LabelSets.Add(labelSet);
        await context.SaveChangesAsync(cancellationToken);

        return labelSet.Id;
    }
}
