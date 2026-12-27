using WebApp.API.EventBus;

namespace WebApp.API.Application.Classification.IntegrationEvents;

public record ClassificationRequestedIntegrationEvent(
    Guid NetworkId,
    string NetworkFileName,
    Guid AudioFileId,
    string AudioFileName,
    int FrameDuration,
    int FrameOverlap
) : IntegrationEvent;
