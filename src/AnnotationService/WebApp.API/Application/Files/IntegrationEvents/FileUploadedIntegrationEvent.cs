using WebApp.API.EventBus;

namespace WebApp.API.Application.Files.IntegrationEvents;

public record FileUploadedIntegrationEvent(
    Guid FileId,
    string FileName,
    string SpecFileName,
    string DenoiseFileName,
    string SpecDenoiseFileName
) : IntegrationEvent;
