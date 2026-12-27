using WebApp.API.EventBus;

namespace WebApp.API.Application.Classification.IntegrationEvents;

public record ClassificationRequestedIntegrationEvent(
    Guid NetworkId,
    string NetworkFileName,
    IReadOnlyList<string> Labels,
    Guid AudioFileId,
    string AudioFileName,
    int FrameDuration,
    int FrameOverlap
) : IntegrationEvent;
