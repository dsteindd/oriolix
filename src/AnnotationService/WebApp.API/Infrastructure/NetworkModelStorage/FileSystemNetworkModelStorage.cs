using WebApp.API.Infrastructure.FileSystem;
using WebApp.API.Models.Classification;

namespace WebApp.API.Infrastructure.NetworkModelStorage;

public class FileSystemNetworkModelStorage : INetworkModelStorage
{
    private const string SubFolder = "networks";
    private readonly string _basePath;

    public FileSystemNetworkModelStorage(FileSystemSettings settings, IWebHostEnvironment environment)
    {
        _basePath = Path.Join(environment.ContentRootPath, settings.PathPrefix, SubFolder);
        Directory.CreateDirectory(_basePath);
    }

    public async Task SaveModelAsync(
        Stream model,
        Guid networkId,
        ModelFormat format,
        CancellationToken cancellationToken)
    {
        await using var fileStream = File.Create(GetModelUri(networkId, format));
        await model.CopyToAsync(fileStream, cancellationToken);
    }

    public void DeleteModel(Guid networkId, ModelFormat format)
    {
        File.Delete(GetModelUri(networkId, format));
    }

    public string GetModelUri(Guid networkId, ModelFormat format)
    {
        var extension = format == ModelFormat.H5 ? ".h5" : "";
        return Path.Join(_basePath, $"{networkId}{extension}");
    }
}
