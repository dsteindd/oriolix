using System.IO.Compression;
using System.Text.Encodings.Web;
using System.Text.Json;
using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Annotations;

public class AnnotationExportDto
{
    public Guid Id { get; init; }
    public required AnnotationLabelDTO Primary { get; init; }
    public AnnotationLabelDTO? Secondary { get; init; }
    public Guid? AnnotatorId { get; init; }
    public string? AnnotatorName { get; init; }
    public Guid FileId { get; init; }
    public required string FileName { get; init; }
    public required List<double> Times { get; init; }
    public required List<double> Frequencies { get; init; }
    public DateTime CreatedAt { get; init; }
}

public record ExportFile(Guid Id, string Name, AudioFileFormat Format);

/// <summary>Writes annotations, spectrograms and optionally the audio of files into a zip archive.</summary>
public class AnnotationExporter(ApplicationDbContext context, IAudioFileStorage storage)
{
    private const string AnnotationFileName = "annotations.json";
    private const string SpectrogramFileName = "spec.png";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        // The export is a file, not markup: keep umlauts readable.
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    /// <summary>Exports one file to the root of the archive. Returns null when it has no annotations.</summary>
    public Task<Stream?> ExportFile(ExportFile file, CancellationToken cancellationToken)
    {
        return Export([file], folderPerFile: false, includeAudio: true, cancellationToken);
    }

    /// <summary>Exports files to one folder each. Returns null when none of them has annotations.</summary>
    public Task<Stream?> ExportFiles(IReadOnlyList<ExportFile> files, CancellationToken cancellationToken)
    {
        return Export(files, folderPerFile: true, includeAudio: false, cancellationToken);
    }

    private async Task<Stream?> Export(
        IReadOnlyList<ExportFile> files,
        bool folderPerFile,
        bool includeAudio,
        CancellationToken cancellationToken)
    {
        var annotations = await GetAnnotations(files, cancellationToken);
        if (annotations.Count == 0) return null;

        // Recordings can be large, so the archive is built on disk. The file disappears with the stream.
        var archive = new FileStream(
            Path.Join(Path.GetTempPath(), Path.GetRandomFileName()),
            FileMode.CreateNew,
            FileAccess.ReadWrite,
            FileShare.None,
            bufferSize: 81920,
            FileOptions.DeleteOnClose | FileOptions.Asynchronous);

        try
        {
            await using (var zip = await ZipArchive.CreateAsync(
                             archive, ZipArchiveMode.Create, leaveOpen: true, entryNameEncoding: null,
                             cancellationToken))
            {
                var usedFolders = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

                foreach (var file in files)
                {
                    if (!annotations.TryGetValue(file.Id, out var fileAnnotations)) continue;

                    var fileName = SafeName(file.Name);
                    var folder = "";
                    if (folderPerFile)
                    {
                        folder = usedFolders.Add(fileName) ? $"{fileName}/" : $"{fileName}_{file.Id}/";
                    }

                    await AddAnnotations(zip, folder + AnnotationFileName, fileAnnotations, cancellationToken);
                    await AddFile(
                        zip, folder + SpectrogramFileName, storage.GetSpectrogramUri(file.Id), cancellationToken);

                    if (includeAudio)
                    {
                        await AddFile(
                            zip, folder + fileName, storage.GetAudioFileUri(file.Id, file.Format), cancellationToken);
                    }
                }
            }

            archive.Position = 0;
            return archive;
        }
        catch
        {
            await archive.DisposeAsync();
            throw;
        }
    }

    private async Task<Dictionary<Guid, List<AnnotationExportDto>>> GetAnnotations(
        IReadOnlyList<ExportFile> files,
        CancellationToken cancellationToken)
    {
        var fileNames = files.ToDictionary(f => f.Id, f => f.Name);
        var fileIds = fileNames.Keys.ToList();

        var annotations = await context.Annotations
            .Where(a => fileIds.Contains(a.FileId))
            .OrderBy(a => a.CreatedAt)
            .SelectAnnotationDtos(context, userId: Guid.Empty)
            .ToListAsync(cancellationToken);

        return annotations
            .Select(a => new AnnotationExportDto
            {
                Id = a.Id,
                Primary = a.PrimaryLabel,
                Secondary = a.SecondaryLabel,
                AnnotatorId = a.AnnotatorId,
                AnnotatorName = a.AnnotatorFullName,
                FileId = a.FileId,
                FileName = fileNames[a.FileId],
                Times = a.Points.Select(p => p.Time).ToList(),
                Frequencies = a.Points.Select(p => p.Frequency).ToList(),
                CreatedAt = a.CreatedAt
            })
            .GroupBy(a => a.FileId)
            .ToDictionary(g => g.Key, g => g.ToList());
    }

    private static async Task AddAnnotations(
        ZipArchive zip,
        string entryName,
        List<AnnotationExportDto> annotations,
        CancellationToken cancellationToken)
    {
        await using var entry = await zip.CreateEntry(entryName).OpenAsync(cancellationToken);
        await JsonSerializer.SerializeAsync(entry, annotations, JsonOptions, cancellationToken);
    }

    private static async Task AddFile(
        ZipArchive zip,
        string entryName,
        string path,
        CancellationToken cancellationToken)
    {
        // The spectrogram is missing until the file has been preprocessed.
        if (!File.Exists(path)) return;

        // Images and most audio are compressed already.
        await zip.CreateEntryFromFileAsync(path, entryName, CompressionLevel.NoCompression, cancellationToken);
    }

    /// <summary>File names come from uploads. Keep them from pointing outside of the archive.</summary>
    private static string SafeName(string name)
    {
        var fileName = name.Replace('\\', '/').Split('/')[^1];
        return fileName is "" or "." or ".." ? "file" : fileName;
    }
}
