using System.ComponentModel.DataAnnotations;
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

    /// <summary>Repeats the preprocessing of a file for which it failed or never came to an end.</summary>
    [HttpPost("files/{id:guid}/preprocessing")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<NoContentResult> RetryPreprocessing(Guid id, CancellationToken cancellationToken)
    {
        await mediator.Send(new RetryPreprocessingCommand(id), cancellationToken);
        return NoContent();
    }

    [HttpGet("files/{id:guid}/spectrogram")]
    public Task<SpectrogramDto> GetSpectrogram(
        Guid id,
        CancellationToken cancellationToken,
        [FromQuery] bool denoise = false)
    {
        return mediator.Send(new GetSpectrogramQuery(id, denoise), cancellationToken);
    }

    /// <summary>
    ///     One pixel of a tile stands for 2^level columns of the spectrogram. Tiles never change once they exist, so
    ///     the browser may keep them.
    /// </summary>
    [HttpGet("files/{id:guid}/spectrogram/tiles/{level:int}/{index:int}")]
    [ResponseCache(Duration = OneHour, Location = ResponseCacheLocation.Client)]
    [ProducesResponseType<FileStreamResult>(StatusCodes.Status200OK)]
    public async Task<FileStreamResult> GetSpectrogramTile(
        Guid id,
        [Range(0, ISpectrogramImages.MaxLevel)] int level,
        [Range(0, int.MaxValue)] int index,
        CancellationToken cancellationToken,
        [FromQuery] bool denoise = false)
    {
        var tile = await mediator.Send(new GetSpectrogramTileQuery(id, denoise, level, index), cancellationToken);
        return File(tile, "image/png");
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
