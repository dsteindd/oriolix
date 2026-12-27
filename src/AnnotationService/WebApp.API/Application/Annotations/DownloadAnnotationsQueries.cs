namespace WebApp.API.Application.Annotations;

/// <summary>Null when the file has no annotations.</summary>
public record DownloadAnnotationsOfFileQuery(Guid FileId) : IRequest<FileDownload?>;

/// <summary>Null when no file of the project has annotations.</summary>
public record DownloadAnnotationsOfProjectQuery(Guid ProjectId) : IRequest<FileDownload?>;

public class DownloadAnnotationsQueryHandler(
    ApplicationDbContext context,
    IProjectAccess access,
    AnnotationExporter exporter
) : IRequestHandler<DownloadAnnotationsOfFileQuery, FileDownload?>,
    IRequestHandler<DownloadAnnotationsOfProjectQuery, FileDownload?>
{
    private const string ContentType = "application/zip";

    public async Task<FileDownload?> Handle(
        DownloadAnnotationsOfFileQuery request,
        CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.View, cancellationToken);

        var file = await context.AudioFiles
            .Where(f => f.Id == request.FileId)
            .Select(f => new ExportFile(f.Id, f.Name, f.Format))
            .SingleOrNotFoundAsync("File", request.FileId, cancellationToken);

        var archive = await exporter.ExportFile(file, cancellationToken);

        return ToDownload(archive, Path.GetFileNameWithoutExtension(file.Name));
    }

    public async Task<FileDownload?> Handle(
        DownloadAnnotationsOfProjectQuery request,
        CancellationToken cancellationToken)
    {
        await access.EnsureProjectAsync(request.ProjectId, ProjectPermission.View, cancellationToken);

        var project = await context.Projects
            .Where(p => p.Id == request.ProjectId)
            .Select(p => new
            {
                p.Name,
                Files = p.Files.OrderBy(f => f.Name).Select(f => new ExportFile(f.Id, f.Name, f.Format)).ToList()
            })
            .SingleOrNotFoundAsync("Project", request.ProjectId, cancellationToken);

        var archive = await exporter.ExportFiles(project.Files, cancellationToken);

        return ToDownload(archive, project.Name);
    }

    private static FileDownload? ToDownload(Stream? archive, string name)
    {
        return archive == null ? null : new FileDownload(archive, ContentType, $"{name}_annotations.zip");
    }
}
