using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebApp.API.Application.Files;
using WebApp.API.Controllers.Models;

namespace WebApp.API.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public class AudioFileController(IMediator mediator) : ControllerBase
{
    private const int OneHour = 3600;

    [HttpGet("projects/{projectId:guid}/files")]
    public Task<List<AudioFileDto>> GetAudioFiles(Guid projectId, CancellationToken cancellationToken)
    {
        return mediator.Send(new GetAudioFilesQuery(projectId), cancellationToken);
    }

    [HttpGet("projects/{projectId:guid}/files/{id:guid}")]
    public Task<AudioFileDto> GetAudioFile(Guid id, CancellationToken cancellationToken)
    {
        return mediator.Send(new GetAudioFileDetailsQuery(id), cancellationToken);
    }

    [HttpPost("projects/{projectId:guid}/files")]
    [DisableRequestSizeLimit]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> Upload(
        Guid projectId,
        [FromForm] AudioFileUploadModel uploadModel,
        CancellationToken cancellationToken)
    {
        await mediator.Send(new CreateAudioFileCommand(
            projectId,
            uploadModel.File,
            uploadModel.Latitude,
            uploadModel.Longitude,
            uploadModel.StartedOn
        ), cancellationToken);
        return NoContent();
    }

    /// <summary>A spectrogram never changes once it exists, so the browser may keep its sections.</summary>
    [HttpGet("files/{id:guid}/spectrogram/image")]
    [ResponseCache(Duration = OneHour, Location = ResponseCacheLocation.Client)]
    [ProducesResponseType<FileStreamResult>(StatusCodes.Status200OK)]
    public async Task<FileStreamResult> GetSpectrogramImage(
        Guid id,
        [FromQuery] SpectrogramQueryFilter filter,
        CancellationToken cancellationToken)
    {
        var image = await mediator.Send(
            new GetSpectrogramImageQuery(id, filter.Denoise, filter.ToViewport(), filter.MaxWidth),
            cancellationToken);
        return File(image, "image/png");
    }

    [HttpGet("files/{id:guid}/download")]
    [ProducesResponseType<FileStreamResult>(StatusCodes.Status200OK)]
    public async Task<FileStreamResult> DownloadAudioFile(
        Guid id,
        CancellationToken cancellationToken,
        [FromQuery] bool denoise = false)
    {
        var download = await mediator.Send(new DownloadAudioFileQuery(id, denoise), cancellationToken);
        return File(download.Content, download.ContentType, download.FileName, enableRangeProcessing: true);
    }

    [HttpDelete("files/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> DeleteAudioFile(Guid id, CancellationToken cancellationToken)
    {
        await mediator.Send(new DeleteAudioFileCommand(id), cancellationToken);
        return NoContent();
    }
}
