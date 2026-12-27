namespace WebApp.API.Models.Classification;

public interface INetworkModelStorage
{
    Task SaveModelAsync(Stream model, Guid networkId, ModelFormat format, CancellationToken cancellationToken);
    void DeleteModel(Guid networkId, ModelFormat format);
    string GetModelUri(Guid networkId, ModelFormat format);
}
