namespace WebApp.API.Application.Files;

public record GetAudioFilesQuery(Guid ProjectId) : IRequest<List<AudioFileDto>>;

public class GetAudioFilesQueryHandler(
    ApplicationDbContext context,
    IProjectAccess access,
    PreprocessingSettings settings
) : IRequestHandler<GetAudioFilesQuery, List<AudioFileDto>>
{
    public async Task<List<AudioFileDto>> Handle(GetAudioFilesQuery request, CancellationToken cancellationToken)
    {
        await access.EnsureProjectAsync(request.ProjectId, ProjectPermission.View, cancellationToken);

        return await context.AudioFiles
            .Where(f => f.ProjectId == request.ProjectId)
            .OrderBy(f => f.UploadedOn)
            .Select(AudioFileDto.Projection(settings.OverdueBefore))
            .ToListAsync(cancellationToken);
    }
}
