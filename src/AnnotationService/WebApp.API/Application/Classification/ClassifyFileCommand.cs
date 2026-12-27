using WebApp.API.Application.Classification.IntegrationEvents;
using WebApp.API.EventBus;
using WebApp.API.Models.AudioFiles;
using WebApp.API.Models.Classification;

namespace WebApp.API.Application.Classification;

public record ClassifyFileCommand(Guid FileId, Guid NetworkModelId) : IRequest<ClassificationReportDto>;

public class ClassifyFileCommandHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access,
    IEventBus eventBus,
    INetworkModelStorage networkModelStorage,
    IAudioFileStorage audioFileStorage
) : IRequestHandler<ClassifyFileCommand, ClassificationReportDto>
{
    public async Task<ClassificationReportDto> Handle(
        ClassifyFileCommand request,
        CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.Contribute, cancellationToken);

        var network = await context.NetworkModels
            .VisibleTo(user.UserId)
            .Where(nm => nm.Id == request.NetworkModelId)
            .Select(nm => new
            {
                nm.Id,
                nm.Format,
                nm.FrameDuration,
                nm.FrameOverlap,
                Labels = nm.Labels.OrderBy(l => l.Index).Select(l => l.Label).ToList()
            })
            .SingleOrNotFoundAsync("Network model", request.NetworkModelId, cancellationToken);

        var file = await context.AudioFiles
            .Where(f => f.Id == request.FileId)
            .Select(f => new { f.Id, f.Format })
            .SingleOrNotFoundAsync("File", request.FileId, cancellationToken);

        var existingReport = await context.ClassificationReports.FirstOrDefaultAsync(
            r => r.ClassifierId == network.Id && r.FileId == file.Id,
            cancellationToken);

        if (existingReport != null) return ClassificationReportDto.From(existingReport);

        // The report has to exist before the worker can answer.
        var report = new ClassificationReport(network.Id, file.Id);
        context.ClassificationReports.Add(report);
        await context.SaveChangesAsync(cancellationToken);

        try
        {
            await eventBus.PublishAsync(new ClassificationRequestedIntegrationEvent(
                network.Id,
                networkModelStorage.GetModelUri(network.Id, network.Format),
                network.Labels,
                file.Id,
                audioFileStorage.GetAudioFileUri(file.Id, file.Format),
                network.FrameDuration,
                network.FrameOverlap
            ), CancellationToken.None);
        }
        catch (ServiceUnavailableException)
        {
            context.ClassificationReports.Remove(report);
            await context.SaveChangesAsync(CancellationToken.None);
            throw;
        }

        return ClassificationReportDto.From(report);
    }
}
