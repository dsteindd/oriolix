namespace WebApp.API.Application.Files;

public record GetAudioFileDetailsQuery(Guid FileId) : IRequest<AudioFileDto>;

public class GetAudioFileDetailsQueryHandler(
    ApplicationDbContext context,
    IProjectAccess access,
    PreprocessingSettings settings
) : IRequestHandler<GetAudioFileDetailsQuery, AudioFileDto>
{
    public async Task<AudioFileDto> Handle(GetAudioFileDetailsQuery request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.View, cancellationToken);

        return await context.AudioFiles
            .Where(f => f.Id == request.FileId)
            .Select(AudioFileDto.Projection(settings.OverdueBefore))
            .SingleOrNotFoundAsync("File", request.FileId, cancellationToken);
    }
}
