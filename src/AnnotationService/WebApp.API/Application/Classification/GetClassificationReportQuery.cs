namespace WebApp.API.Application.Classification;

public record GetClassificationReportQuery(Guid ReportId) : IRequest<ClassificationReportDto>;

public class GetClassificationReportQueryHandler(ApplicationDbContext context, IProjectAccess access)
    : IRequestHandler<GetClassificationReportQuery, ClassificationReportDto>
{
    public async Task<ClassificationReportDto> Handle(
        GetClassificationReportQuery request,
        CancellationToken cancellationToken)
    {
        var report = await context.ClassificationReports
            .AsNoTracking()
            .Where(r => r.Id == request.ReportId)
            .SingleOrNotFoundAsync("Report", request.ReportId, cancellationToken);

        await access.EnsureFileAsync(report.FileId, ProjectPermission.View, cancellationToken);

        return ClassificationReportDto.From(report);
    }
}
