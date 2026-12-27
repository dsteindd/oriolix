namespace WebApp.API.Application.LabelSets;

public record GetProjectLabelsQuery(Guid ProjectId) : IRequest<ProjectLabelsDTO>;

public class GetProjectLabelsQueryHandler(ApplicationDbContext context, IProjectAccess access)
    : IRequestHandler<GetProjectLabelsQuery, ProjectLabelsDTO>
{
    public async Task<ProjectLabelsDTO> Handle(GetProjectLabelsQuery request, CancellationToken cancellationToken)
    {
        await access.EnsureProjectAsync(request.ProjectId, ProjectPermission.View, cancellationToken);

        var labelSets = await context.Projects
            .Where(p => p.Id == request.ProjectId)
            .Select(p => new { p.PrimaryLabelSetId, p.SecondaryLabelSetId })
            .SingleOrNotFoundAsync("Project", request.ProjectId, cancellationToken);

        return new ProjectLabelsDTO(
            await GetLabels(labelSets.PrimaryLabelSetId, cancellationToken),
            await GetLabels(labelSets.SecondaryLabelSetId, cancellationToken));
    }

    private async Task<List<LabelDTO>> GetLabels(Guid? labelSetId, CancellationToken cancellationToken)
    {
        if (labelSetId is null) return [];

        return await context.Labels
            .Where(l => l.LabelSetId == labelSetId)
            .OrderBy(l => l.Name)
            .Select(l => new LabelDTO(l.Id, l.Name, l.AltName))
            .ToListAsync(cancellationToken);
    }
}
